import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { hash } from 'bcryptjs';
import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { SecurityTokenType } from '../../generated/prisma/enums';
import { AuditService } from '../audit/audit.service';
import { normalizeLoginIdentifier } from '../auth/login-identifier';
import { EmailService } from '../messaging/email.service';
import { SmsService } from '../messaging/sms.service';
import { PrismaService } from '../prisma/prisma.service';
import { RequestPasswordResetDto } from './dto/request-password-reset.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';

const TTL_SECONDS = 600;
const REQUEST_WINDOW_MS = 10 * 60_000;
const REQUEST_LIMIT = 3;

type RecoveryTarget = {
  userId: string;
  target: string;
  channel: 'email' | 'phone';
};

@Injectable()
export class PasswordRecoveryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly email: EmailService,
    private readonly sms: SmsService,
    private readonly config: ConfigService,
    private readonly audit: AuditService,
  ) {}

  async request(dto: RequestPasswordResetDto) {
    const recovery = await this.resolve(dto.identifier);
    if (!recovery) return { sent: true, expiresIn: TTL_SECONDS };

    const recent = await this.prisma.securityToken.count({
      where: {
        target: recovery.target,
        type: SecurityTokenType.PASSWORD_RESET,
        createdAt: { gte: new Date(Date.now() - REQUEST_WINDOW_MS) },
      },
    });
    if (recent >= REQUEST_LIMIT) {
      throw new HttpException('Too many OTP requests', HttpStatus.TOO_MANY_REQUESTS);
    }

    await this.prisma.securityToken.updateMany({
      where: {
        target: recovery.target,
        type: SecurityTokenType.PASSWORD_RESET,
        status: 'ACTIVE',
      },
      data: { status: 'REVOKED', revokedAt: new Date() },
    });

    const code = randomInt(100000, 1000000).toString();
    await this.prisma.securityToken.create({
      data: {
        publicId: this.publicId('otp'),
        userId: recovery.userId,
        type: SecurityTokenType.PASSWORD_RESET,
        target: recovery.target,
        tokenHash: this.codeHash(recovery.target, code),
        expiresAt: new Date(Date.now() + TTL_SECONDS * 1000),
      },
    });

    const isTest = this.config.get<string>('NODE_ENV') === 'test';
    if (!isTest) {
      if (recovery.channel === 'email') {
        await this.email.send(
          recovery.target,
          'استعادة حساب السعد',
          `رمز استعادة حسابك هو: ${code}\nصالح لمدة 10 دقائق. إذا لم تطلب الاستعادة فتجاهل الرسالة.`,
        );
      } else {
        await this.sms.send(
          recovery.target,
          `رمز استعادة حساب السعد: ${code}. صالح لمدة 10 دقائق.`,
        );
      }
    }

    await this.audit.write({
      actorId: recovery.userId,
      module: 'AUTH',
      action: 'PASSWORD_RESET_REQUESTED',
      entityType: 'User',
      entityId: recovery.userId,
      metadata: {
        channel: recovery.channel,
        targetHash: this.sha256(recovery.target),
      },
    });

    return {
      sent: true,
      expiresIn: TTL_SECONDS,
      ...(isTest ? { testCode: code } : {}),
    };
  }

  async reset(dto: ResetPasswordDto) {
    const identifier = dto.identifier?.trim() || dto.email?.trim();
    if (!identifier) throw new BadRequestException('Account identifier is required');

    const recovery = await this.resolve(identifier);
    if (!recovery) throw new BadRequestException('Invalid or expired OTP');

    const token = await this.prisma.securityToken.findFirst({
      where: {
        userId: recovery.userId,
        target: recovery.target,
        type: SecurityTokenType.PASSWORD_RESET,
        status: 'ACTIVE',
      },
      orderBy: { createdAt: 'desc' },
    });
    if (!token || token.expiresAt <= new Date()) {
      throw new BadRequestException('Invalid or expired OTP');
    }
    if (token.attemptCount >= token.maxAttempts) {
      throw new BadRequestException('Invalid or expired OTP');
    }

    const supplied = Buffer.from(this.codeHash(recovery.target, dto.code));
    const stored = Buffer.from(token.tokenHash);
    const valid = supplied.length === stored.length && timingSafeEqual(supplied, stored);
    if (!valid) {
      await this.prisma.securityToken.updateMany({
        where: {
          id: token.id,
          status: 'ACTIVE',
          expiresAt: { gt: new Date() },
          attemptCount: { lt: token.maxAttempts },
        },
        data: { attemptCount: { increment: 1 } },
      });
      throw new BadRequestException('Invalid or expired OTP');
    }

    const passwordHash = await hash(dto.newPassword, 12);
    await this.prisma.$transaction(async (tx) => {
      const changedAt = new Date();
      // A reset code is single-use, including simultaneous submissions.
      const consumed = await tx.securityToken.updateMany({
        where: {
          id: token.id,
          userId: recovery.userId,
          status: 'ACTIVE',
          expiresAt: { gt: changedAt },
          attemptCount: { lt: token.maxAttempts },
        },
        data: { status: 'USED', usedAt: changedAt },
      });
      if (consumed.count !== 1) {
        throw new BadRequestException('Invalid or expired OTP');
      }
      const updated = await tx.user.updateMany({
        where: {
          id: recovery.userId,
          status: 'ACTIVE',
          deletedAt: null,
          ...(recovery.channel === 'email'
            ? { normalizedEmail: recovery.target }
            : { normalizedPhone: recovery.target }),
        },
        data: {
          passwordHash,
          passwordChangedAt: changedAt,
          failedLoginCount: 0,
          lockedUntil: null,
          ...(recovery.channel === 'email'
            ? { emailVerifiedAt: changedAt }
            : { phoneVerifiedAt: changedAt }),
        },
      });
      if (updated.count !== 1) {
        throw new BadRequestException('Invalid or expired OTP');
      }
      await tx.userSession.updateMany({
        where: { userId: recovery.userId, status: 'ACTIVE' },
        data: {
          status: 'REVOKED',
          revokedAt: changedAt,
          revokeReason: 'PASSWORD_RESET',
        },
      });
    });

    await this.audit.write({
      actorId: recovery.userId,
      module: 'AUTH',
      action: 'PASSWORD_RESET_COMPLETED',
      entityType: 'User',
      entityId: recovery.userId,
      metadata: { channel: recovery.channel, sessionsRevoked: true },
    });

    return { reset: true };
  }

  private async resolve(identifier: string): Promise<RecoveryTarget | null> {
    const parsed = normalizeLoginIdentifier(identifier);
    const user =
      parsed.kind === 'email'
        ? await this.prisma.user.findUnique({ where: { normalizedEmail: parsed.normalized } })
        : parsed.kind === 'phone'
          ? await this.prisma.user.findUnique({ where: { normalizedPhone: parsed.normalized } })
          : await this.prisma.user.findUnique({ where: { normalizedUsername: parsed.normalized } });

    if (!user || user.deletedAt || user.status !== 'ACTIVE') return null;
    if (parsed.kind === 'phone' && user.normalizedPhone) {
      return { userId: user.id, target: user.normalizedPhone, channel: 'phone' };
    }
    if (parsed.kind === 'email' && user.normalizedEmail) {
      return { userId: user.id, target: user.normalizedEmail, channel: 'email' };
    }
    if (user.normalizedEmail) {
      return { userId: user.id, target: user.normalizedEmail, channel: 'email' };
    }
    if (user.normalizedPhone) {
      return { userId: user.id, target: user.normalizedPhone, channel: 'phone' };
    }
    return null;
  }

  private codeHash(target: string, code: string) {
    return this.sha256(`${target}:${SecurityTokenType.PASSWORD_RESET}:${code}`);
  }

  private sha256(value: string) {
    return createHash('sha256').update(value).digest('hex');
  }

  private publicId(prefix: string) {
    return `${prefix}_${randomBytes(8).toString('hex')}`.slice(0, 20);
  }
}
