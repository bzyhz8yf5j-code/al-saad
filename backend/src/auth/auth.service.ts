import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { compare, hash } from 'bcryptjs';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { AuditService } from '../audit/audit.service';
import { durationToSeconds } from '../common/duration';
import { PrismaService } from '../prisma/prisma.service';
import { TwoFactorService } from '../two-factor/two-factor.service';
import { UsersService } from '../users/users.service';
import type { AuthTokens, JwtPayload, LoginResult } from './auth.types';
import { CompleteTwoFactorLoginDto } from './dto/complete-two-factor-login.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import {
  E164_PHONE_PATTERN,
  normalizeLoginIdentifier,
  normalizePhone,
  normalizeUsername,
} from './login-identifier';

const MAX_FAILED_LOGIN_ATTEMPTS = 5;
const ACCOUNT_LOCK_MINUTES = 15;

export interface LoginContext {
  ipAddress?: string;
  userAgent?: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly audit: AuditService,
    private readonly twoFactor: TwoFactorService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthTokens> {
    const normalizedEmail = dto.email?.trim().toLowerCase();
    const normalizedPhone = dto.phone ? normalizePhone(dto.phone) : undefined;
    const normalizedUsername = dto.username
      ? normalizeUsername(dto.username)
      : undefined;

    if (!normalizedEmail && !normalizedPhone) {
      throw new BadRequestException('Email or phone is required');
    }
    if (normalizedPhone && !E164_PHONE_PATTERN.test(normalizedPhone)) {
      throw new BadRequestException('Phone must use E.164 international format');
    }

    const [existingEmail, existingPhone, existingUsername] = await Promise.all([
      normalizedEmail
        ? this.users.findByEmail(normalizedEmail)
        : Promise.resolve(null),
      normalizedPhone
        ? this.prisma.user.findUnique({ where: { normalizedPhone } })
        : Promise.resolve(null),
      normalizedUsername
        ? this.prisma.user.findUnique({ where: { normalizedUsername } })
        : Promise.resolve(null),
    ]);
    if (existingEmail || existingPhone || existingUsername) {
      throw new ConflictException('Email, phone, or username is unavailable');
    }

    const passwordHash = await hash(dto.password, 12);
    const user = await this.prisma.user.create({
      data: {
        publicId: this.publicId('usr'),
        email: dto.email?.trim(),
        normalizedEmail,
        phone: normalizedPhone,
        normalizedPhone,
        username: dto.username?.normalize('NFKC').trim(),
        normalizedUsername,
        passwordHash,
        status: 'ACTIVE',
        profile: {
          create: {
            publicId: this.publicId('prf'),
            fullName: dto.fullName.trim(),
            gender: dto.gender,
            birthDate: dto.birthDate,
            countryCode: dto.countryCode?.toUpperCase(),
            city: dto.city?.trim(),
          },
        },
      },
      select: { id: true },
    }).catch((error: unknown) => {
      // A concurrent registration may pass the preliminary lookup but lose
      // the database uniqueness race. Return the same conflict as above.
      if (typeof error === 'object' && error !== null &&
          'code' in error && error.code === 'P2002') {
        throw new ConflictException('Email, phone, or username is unavailable');
      }
      throw error;
    });

    return this.createSession(user.id);
  }

  async login(dto: LoginDto, context: LoginContext = {}): Promise<LoginResult> {
    const rawIdentifier = dto.identifier?.trim() || dto.email?.trim();
    if (!rawIdentifier) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const loginIdentifier = normalizeLoginIdentifier(rawIdentifier);
    const identifierHash = this.sha256(
      `${loginIdentifier.kind}:${loginIdentifier.normalized}`,
    );
    const user =
      loginIdentifier.kind === 'email'
        ? await this.users.findByEmail(loginIdentifier.normalized)
        : loginIdentifier.kind === 'phone'
          ? await this.prisma.user.findUnique({
              where: { normalizedPhone: loginIdentifier.normalized },
              include: { profile: true },
            })
          : await this.prisma.user.findUnique({
              where: { normalizedUsername: loginIdentifier.normalized },
              include: { profile: true },
            });
    const now = new Date();

    if (user?.lockedUntil && user.lockedUntil > now) {
      await this.recordLoginAttempt(
        user.id,
        identifierHash,
        false,
        'ACCOUNT_LOCKED',
        context,
      );
      throw new UnauthorizedException('Invalid credentials');
    }

    const valid = user?.passwordHash
      ? await compare(dto.password, user.passwordHash)
      : false;

    if (!user || !valid || user.status !== 'ACTIVE' || user.deletedAt !== null) {
      await this.recordLoginAttempt(
        user?.id,
        identifierHash,
        false,
        !user ? 'UNKNOWN_ACCOUNT' : 'INVALID_CREDENTIALS',
        context,
      );

      if (user) {
        const previousFailures =
          user.lockedUntil && user.lockedUntil <= now
            ? 0
            : user.failedLoginCount;
        const failedLoginCount = previousFailures + 1;
        const shouldLock = failedLoginCount >= MAX_FAILED_LOGIN_ATTEMPTS;
        const lockedUntil = shouldLock
          ? new Date(now.getTime() + ACCOUNT_LOCK_MINUTES * 60_000)
          : null;

        await this.prisma.user.update({
          where: { id: user.id },
          data: { failedLoginCount, lockedUntil },
        });

        if (shouldLock) {
          await this.audit.write({
            actorId: user.id,
            module: 'AUTH',
            action: 'ACCOUNT_TEMPORARILY_LOCKED',
            entityType: 'User',
            entityId: user.id,
            metadata: {
              failedLoginCount,
              lockMinutes: ACCOUNT_LOCK_MINUTES,
            },
            ipAddress: context.ipAddress,
            userAgent: context.userAgent,
          });
        }
      }

      throw new UnauthorizedException('Invalid credentials');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { failedLoginCount: 0, lockedUntil: null },
    });

    if (await this.twoFactor.isEnabled(user.id)) {
      return this.twoFactor.createLoginChallenge(user.id);
    }

    await this.completeSuccessfulLogin(user.id, identifierHash, context);
    return this.createSession(user.id);
  }

  async completeTwoFactorLogin(
    dto: CompleteTwoFactorLoginDto,
    context: LoginContext = {},
  ): Promise<AuthTokens> {
    const userId = await this.twoFactor.consumeLoginChallenge(
      dto.challengeToken,
      dto.code,
    );
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        normalizedEmail: true,
        normalizedPhone: true,
        normalizedUsername: true,
        status: true,
        deletedAt: true,
      },
    });
    if (!user || user.status !== 'ACTIVE' || user.deletedAt !== null) {
      throw new UnauthorizedException('Account is not available');
    }

    const identifier = user.normalizedEmail
      ? `email:${user.normalizedEmail}`
      : user.normalizedPhone
        ? `phone:${user.normalizedPhone}`
        : user.normalizedUsername
          ? `username:${user.normalizedUsername}`
          : `user:${userId}`;

    await this.completeSuccessfulLogin(
      userId,
      this.sha256(identifier),
      context,
    );
    return this.createSession(userId);
  }

  async refresh(rawRefreshToken: string): Promise<AuthTokens> {
    const refreshSecret = this.config.getOrThrow<string>('JWT_REFRESH_SECRET');
    let payload: JwtPayload;
    try {
      payload = await this.jwt.verifyAsync<JwtPayload>(rawRefreshToken, {
        secret: refreshSecret,
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
    if (payload.typ !== 'refresh') {
      throw new UnauthorizedException('Invalid token type');
    }

    const tokenHash = this.sha256(rawRefreshToken);
    const rotatedAt = new Date();

    return this.prisma.$transaction(async (database) => {
      const rotation = await database.userSession.updateMany({
        where: {
          id: payload.sid,
          userId: payload.sub,
          status: 'ACTIVE',
          refreshTokenHash: tokenHash,
          refreshExpiresAt: { gt: rotatedAt },
          user: { is: { status: 'ACTIVE', deletedAt: null } },
        },
        data: {
          status: 'REVOKED',
          revokedAt: rotatedAt,
          revokeReason: 'ROTATED',
        },
      });

      if (rotation.count !== 1) {
        throw new UnauthorizedException('Session is no longer active');
      }

      return this.createSession(payload.sub, database);
    });
  }

  async logout(userId: string, sessionId: string): Promise<void> {
    await this.prisma.userSession.updateMany({
      where: { id: sessionId, userId, status: 'ACTIVE' },
      data: {
        status: 'REVOKED',
        revokedAt: new Date(),
        revokeReason: 'LOGOUT',
      },
    });
  }

  private async completeSuccessfulLogin(
    userId: string,
    identifierHash: string,
    context: LoginContext,
  ): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: userId },
        data: {
          lastLoginAt: new Date(),
          failedLoginCount: 0,
          lockedUntil: null,
        },
      }),
      this.prisma.loginAttempt.create({
        data: {
          userId,
          identifierHash,
          wasSuccessful: true,
          ipAddress: context.ipAddress,
          userAgent: context.userAgent,
        },
      }),
    ]);
  }

  private recordLoginAttempt(
    userId: string | undefined,
    identifierHash: string,
    wasSuccessful: boolean,
    failureReason: string | undefined,
    context: LoginContext,
  ) {
    return this.prisma.loginAttempt.create({
      data: {
        userId,
        identifierHash,
        wasSuccessful,
        failureReason,
        ipAddress: context.ipAddress,
        userAgent: context.userAgent,
      },
    });
  }

  private async createSession(
    userId: string,
    database: Pick<PrismaService, 'userSession'> = this.prisma,
  ): Promise<AuthTokens> {
    const sessionId = randomUUID();
    const refreshDays = this.config.get<number>('JWT_REFRESH_TTL_DAYS') ?? 30;
    const accessTtlSeconds = durationToSeconds(
      this.config.get<string>('JWT_ACCESS_TTL'),
      900,
    );
    const issuedAt = new Date();
    const expiresAt = new Date(issuedAt.getTime() + accessTtlSeconds * 1_000);
    const refreshExpiresAt = new Date(
      issuedAt.getTime() + refreshDays * 86_400_000,
    );

    const accessPayload: JwtPayload = {
      sub: userId,
      sid: sessionId,
      typ: 'access',
    };
    const refreshPayload: JwtPayload = {
      sub: userId,
      sid: sessionId,
      typ: 'refresh',
    };

    const accessToken = await this.jwt.signAsync(accessPayload, {
      secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'),
      expiresIn: accessTtlSeconds,
    });
    const refreshToken = await this.jwt.signAsync(refreshPayload, {
      secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
      expiresIn: refreshDays * 86_400,
    });

    await database.userSession.create({
      data: {
        id: sessionId,
        publicId: this.publicId('ses'),
        userId,
        accessTokenHash: this.sha256(accessToken),
        refreshTokenHash: this.sha256(refreshToken),
        issuedAt,
        expiresAt,
        refreshExpiresAt,
      },
    });

    return {
      accessToken,
      refreshToken,
      expiresIn: accessTtlSeconds,
    };
  }

  private sha256(value: string): string {
    return createHash('sha256').update(value).digest('hex');
  }

  private publicId(prefix: string): string {
    return `${prefix}_${randomBytes(8).toString('hex')}`.slice(0, 20);
  }
}
