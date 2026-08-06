import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { hash } from 'bcryptjs';
import {
  createHash,
  randomBytes,
  randomInt,
  timingSafeEqual,
} from 'node:crypto';
import { AuditService } from '../audit/audit.service';
import { EmailService } from '../messaging/email.service';
import { PrismaService } from '../prisma/prisma.service';
import { RequestOtpDto } from './dto/request-otp.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';

const OTP_TTL_SECONDS = 600;
const OTP_REQUEST_WINDOW_MS = 10 * 60_000;
const OTP_REQUEST_LIMIT = 3;

@Injectable()
export class OtpService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly email: EmailService,
    private readonly config: ConfigService,
    private readonly audit: AuditService,
  ) {}

  async request(dto: RequestOtpDto) {
    const target = this.normalizeEmail(dto.email);
    const user = await this.prisma.user.findUnique({
      where: { normalizedEmail: target },
      select: { id: true },
    });

    // Keep account existence private for public recovery requests.
    if (!user) {
      return { sent: true, expiresIn: OTP_TTL_SECONDS };
    }

    const recent = await this.prisma.securityToken.count({
      where: {
        target,
        type: dto.type,
        createdAt: { gte: new Date(Date.now() - OTP_REQUEST_WINDOW_MS) },
      },
    });

    if (recent >= OTP_REQUEST_LIMIT) {
      throw new HttpException(
        'Too many OTP requests',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    await this.prisma.securityToken.updateMany({
      where: { target, type: dto.type, status: 'ACTIVE' },
      data: { status: 'REVOKED', revokedAt: new Date() },
    });

    const code = randomInt(100000, 1000000).toString();
    await this.prisma.securityToken.create({
      data: {
        publicId: this.publicId('otp'),
        userId: user.id,
        type: dto.type,
        target,
        tokenHash: this.codeHash(target, dto.type, code),
        expiresAt: new Date(Date.now() + OTP_TTL_SECONDS * 1_000),
      },
    });

    const isTest = this.config.get<string>('NODE_ENV') === 'test';
    if (!isTest) {
      await this.email.send(
        target,
        'رمز التحقق من السعد',
        `رمز التحقق الخاص بك هو: ${code}\nصالح لمدة 10 دقائق.`,
      );
    }

    await this.audit.write({
      actorId: user.id,
      module: 'AUTH',
      action: 'OTP_REQUESTED',
      entityType: 'SecurityToken',
      metadata: {
        type: dto.type,
        targetHash: this.sha256(target),
      },
    });

    return {
      sent: true,
      expiresIn: OTP_TTL_SECONDS,
      ...(isTest ? { testCode: code } : {}),
    };
  }

  async verify(dto: VerifyOtpDto) {
    const target = this.normalizeEmail(dto.email);
    const token = await this.validateCode(target, dto.type, dto.code);

    await this.prisma.$transaction(async (tx) => {
      await tx.securityToken.update({
        where: { id: token.id },
        data: { status: 'USED', usedAt: new Date() },
      });

      if (dto.type === 'EMAIL_VERIFICATION' && token.userId) {
        await tx.user.update({
          where: { id: token.userId },
          data: { emailVerifiedAt: new Date() },
        });
      }
    });

    await this.audit.write({
      actorId: token.userId ?? undefined,
      module: 'AUTH',
      action: 'OTP_VERIFIED',
      entityType: 'SecurityToken',
      entityId: token.id,
      metadata: { type: dto.type },
    });

    return { verified: true };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const target = this.normalizeEmail(dto.email);
    const user = await this.prisma.user.findUnique({
      where: { normalizedEmail: target },
      select: { id: true },
    });

    if (!user) throw new BadRequestException('Invalid or expired OTP');

    const token = await this.validateCode(
      target,
      'PASSWORD_RESET',
      dto.code,
    );
    if (token.userId !== user.id) {
      throw new BadRequestException('Invalid or expired OTP');
    }

    const passwordHash = await hash(dto.newPassword, 12);
    const changedAt = new Date();

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: {
          passwordHash,
          passwordChangedAt: changedAt,
          failedLoginCount: 0,
          lockedUntil: null,
        },
      });
      await tx.userSession.updateMany({
        where: { userId: user.id, status: 'ACTIVE' },
        data: {
          status: 'REVOKED',
          revokedAt: changedAt,
          revokeReason: 'PASSWORD_RESET',
        },
      });
      await tx.securityToken.update({
        where: { id: token.id },
        data: { status: 'USED', usedAt: changedAt },
      });
    });

    await this.audit.write({
      actorId: user.id,
      module: 'AUTH',
      action: 'PASSWORD_RESET_COMPLETED',
      entityType: 'User',
      entityId: user.id,
      metadata: { sessionsRevoked: true },
    });

    return { reset: true };
  }

  private async validateCode(
    target: string,
    type: RequestOtpDto['type'],
    code: string,
  ) {
    const token = await this.prisma.securityToken.findFirst({
      where: { target, type, status: 'ACTIVE' },
      orderBy: { createdAt: 'desc' },
    });

    if (!token) throw new BadRequestException('Invalid or expired OTP');

    if (token.expiresAt <= new Date()) {
      await this.prisma.securityToken.update({
        where: { id: token.id },
        data: { status: 'EXPIRED' },
      });
      throw new BadRequestException('Invalid or expired OTP');
    }

    if (token.attemptCount >= token.maxAttempts) {
      await this.prisma.securityToken.update({
        where: { id: token.id },
        data: { status: 'REVOKED', revokedAt: new Date() },
      });
      throw new BadRequestException('OTP attempt limit reached');
    }

    const supplied = Buffer.from(this.codeHash(target, type, code));
    const stored = Buffer.from(token.tokenHash);
    const valid =
      supplied.length === stored.length && timingSafeEqual(supplied, stored);

    if (!valid) {
      const nextAttemptCount = token.attemptCount + 1;
      await this.prisma.securityToken.update({
        where: { id: token.id },
        data: {
          attemptCount: nextAttemptCount,
          ...(nextAttemptCount >= token.maxAttempts
            ? { status: 'REVOKED', revokedAt: new Date() }
            : {}),
        },
      });

      await this.audit.write({
        actorId: token.userId ?? undefined,
        module: 'AUTH',
        action: 'OTP_VERIFICATION_FAILED',
        entityType: 'SecurityToken',
        entityId: token.id,
        metadata: { type, attemptCount: nextAttemptCount },
      });

      throw new BadRequestException('Invalid or expired OTP');
    }

    return token;
  }

  private normalizeEmail(value: string): string {
    return value.trim().toLowerCase();
  }

  private codeHash(target: string, type: string, code: string): string {
    return this.sha256(`${target}:${type}:${code}`);
  }

  private sha256(value: string): string {
    return createHash('sha256').update(value).digest('hex');
  }

  private publicId(prefix: string): string {
    return `${prefix}_${randomBytes(8).toString('hex')}`.slice(0, 20);
  }
}
