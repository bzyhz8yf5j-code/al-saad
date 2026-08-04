import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { createHash, randomBytes, randomInt } from 'node:crypto';
import { EmailService } from '../messaging/email.service';
import { PrismaService } from '../prisma/prisma.service';
import { RequestOtpDto } from './dto/request-otp.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';

@Injectable()
export class OtpService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly email: EmailService,
  ) {}

  async request(dto: RequestOtpDto) {
    const target = dto.email.trim().toLowerCase();

    const recent = await this.prisma.securityToken.count({
      where: {
        target,
        type: dto.type,
        createdAt: {
          gte: new Date(Date.now() - 10 * 60_000),
        },
      },
    });

    if (recent >= 3) {
      throw new HttpException(
        'Too many OTP requests',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    await this.prisma.securityToken.updateMany({
      where: {
        target,
        type: dto.type,
        status: 'ACTIVE',
      },
      data: {
        status: 'REVOKED',
        revokedAt: new Date(),
      },
    });

    const code = randomInt(100000, 1000000).toString();

    await this.prisma.securityToken.create({
      data: {
        publicId: this.publicId('otp'),
        type: dto.type,
        target,
        tokenHash: this.sha256(`${target}:${dto.type}:${code}`),
        expiresAt: new Date(Date.now() + 10 * 60_000),
      },
    });

    await this.email.send(
      target,
      'رمز التحقق من السعد',
      `رمز التحقق الخاص بك هو: ${code}\nصالح لمدة 10 دقائق.`,
    );

    return {
      sent: true,
      expiresIn: 600,
    };
  }

  async verify(dto: VerifyOtpDto) {
    const target = dto.email.trim().toLowerCase();
    const tokenHash = this.sha256(
      `${target}:${dto.type}:${dto.code}`,
    );

    const token = await this.prisma.securityToken.findUnique({
      where: { tokenHash },
    });

    if (
      !token ||
      token.target !== target ||
      token.type !== dto.type ||
      token.status !== 'ACTIVE' ||
      token.expiresAt <= new Date()
    ) {
      await this.prisma.securityToken.updateMany({
        where: {
          target,
          type: dto.type,
          status: 'ACTIVE',
        },
        data: {
          attemptCount: {
            increment: 1,
          },
        },
      });

      throw new BadRequestException('Invalid or expired OTP');
    }

    if (token.attemptCount >= token.maxAttempts) {
      throw new BadRequestException('OTP attempt limit reached');
    }

    await this.prisma.securityToken.update({
      where: { id: token.id },
      data: {
        status: 'USED',
        usedAt: new Date(),
      },
    });

    if (dto.type === 'EMAIL_VERIFICATION') {
      await this.prisma.user.updateMany({
        where: {
          normalizedEmail: target,
          emailVerifiedAt: null,
        },
        data: {
          emailVerifiedAt: new Date(),
        },
      });
    }

    return {
      verified: true,
    };
  }

  private sha256(value: string): string {
    return createHash('sha256').update(value).digest('hex');
  }

  private publicId(prefix: string): string {
    return `${prefix}_${randomBytes(8).toString('hex')}`.slice(0, 20);
  }
}
