import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class InteractionRateLimitService {
  constructor(private readonly prisma: PrismaService) {}

  async assertDirectMessageAllowed(userId: string): Promise<void> {
    await this.assertAuditWindow({
      userId,
      action: 'DIRECT_MESSAGE_SENT',
      limits: [
        { milliseconds: 60_000, maximum: 20, label: 'one minute' },
        { milliseconds: 24 * 60 * 60_000, maximum: 500, label: 'one day' },
      ],
    });
  }

  async assertGroupInvitationAllowed(userId: string): Promise<void> {
    await this.assertAuditWindow({
      userId,
      action: 'GROUP_INVITATION_SENT',
      limits: [
        { milliseconds: 10 * 60_000, maximum: 10, label: 'ten minutes' },
        { milliseconds: 24 * 60 * 60_000, maximum: 100, label: 'one day' },
      ],
    });
  }

  async assertReportAllowed(userId: string): Promise<void> {
    const since = new Date(Date.now() - 24 * 60 * 60_000);
    const count = await this.prisma.abuseReport.count({
      where: { reporterId: userId, createdAt: { gte: since } },
    });
    if (count >= 20) {
      this.reject('REPORT_DAILY_LIMIT', 'Too many reports were submitted in one day');
    }
  }

  private async assertAuditWindow(input: {
    userId: string;
    action: string;
    limits: Array<{ milliseconds: number; maximum: number; label: string }>;
  }): Promise<void> {
    for (const limit of input.limits) {
      const since = new Date(Date.now() - limit.milliseconds);
      const count = await this.prisma.auditLog.count({
        where: {
          actorId: input.userId,
          module: { in: ['MESSAGING', 'GROUPS'] },
          action: input.action,
          occurredAt: { gte: since },
        },
      });
      if (count >= limit.maximum) {
        this.reject(
          `${input.action}_RATE_LIMIT`,
          `Rate limit exceeded for ${limit.label}`,
        );
      }
    }
  }

  private reject(code: string, message: string): never {
    throw new HttpException(
      {
        statusCode: HttpStatus.TOO_MANY_REQUESTS,
        code,
        message,
      },
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}
