import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { compare, hash } from 'bcryptjs';
import type { SignOptions } from 'jsonwebtoken';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from '../users/users.service';
import type { AuthTokens, JwtPayload } from './auth.types';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthTokens> {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const existing = await this.users.findByEmail(normalizedEmail);

    if (existing) {
      throw new ConflictException('Email is already registered');
    }

    const passwordHash = await hash(dto.password, 12);

    const user = await this.prisma.user.create({
      data: {
        publicId: this.publicId('usr'),
        email: dto.email.trim(),
        normalizedEmail,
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
    });

    return this.createSession(user.id);
  }

  async login(dto: LoginDto): Promise<AuthTokens> {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const user = await this.users.findByEmail(normalizedEmail);

    const valid = user?.passwordHash
      ? await compare(dto.password, user.passwordHash)
      : false;

    if (!user || !valid || user.status !== 'ACTIVE') {
      throw new UnauthorizedException('Invalid credentials');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        lastLoginAt: new Date(),
        failedLoginCount: 0,
      },
    });

    return this.createSession(user.id);
  }

  async refresh(rawRefreshToken: string): Promise<AuthTokens> {
    const refreshSecret =
      this.config.getOrThrow<string>('JWT_REFRESH_SECRET');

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

    const session = await this.prisma.userSession.findUnique({
      where: { id: payload.sid },
    });

    const tokenHash = this.sha256(rawRefreshToken);

    if (
      !session ||
      session.userId !== payload.sub ||
      session.status !== 'ACTIVE' ||
      session.refreshTokenHash !== tokenHash ||
      session.refreshExpiresAt <= new Date()
    ) {
      throw new UnauthorizedException('Session is no longer active');
    }

    await this.prisma.userSession.update({
      where: { id: session.id },
      data: {
        status: 'REVOKED',
        revokedAt: new Date(),
        revokeReason: 'ROTATED',
      },
    });

    return this.createSession(session.userId);
  }

  async logout(userId: string, sessionId: string): Promise<void> {
    await this.prisma.userSession.updateMany({
      where: {
        id: sessionId,
        userId,
        status: 'ACTIVE',
      },
      data: {
        status: 'REVOKED',
        revokedAt: new Date(),
        revokeReason: 'LOGOUT',
      },
    });
  }

  private async createSession(userId: string): Promise<AuthTokens> {
    const sessionId = randomUUID();
    const refreshDays =
      this.config.get<number>('JWT_REFRESH_TTL_DAYS') ?? 30;

    const accessTtl = (
      this.config.get<string>('JWT_ACCESS_TTL') ?? '15m'
    ) as SignOptions['expiresIn'];

    const refreshTtl =
      `${refreshDays}d` as SignOptions['expiresIn'];

    const issuedAt = new Date();
    const accessExpiresAt = new Date(issuedAt.getTime() + 15 * 60_000);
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
      expiresIn: accessTtl,
    });

    const refreshToken = await this.jwt.signAsync(refreshPayload, {
      secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
      expiresIn: refreshTtl,
    });

    await this.prisma.userSession.create({
      data: {
        id: sessionId,
        publicId: this.publicId('ses'),
        userId,
        accessTokenHash: this.sha256(accessToken),
        refreshTokenHash: this.sha256(refreshToken),
        issuedAt,
        expiresAt: accessExpiresAt,
        refreshExpiresAt,
      },
    });

    return {
      accessToken,
      refreshToken,
      expiresIn: 900,
    };
  }

  private sha256(value: string): string {
    return createHash('sha256').update(value).digest('hex');
  }

  private publicId(prefix: string): string {
    return `${prefix}_${randomBytes(8).toString('hex')}`.slice(0, 20);
  }
}
