import { Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { Prisma } from '../../generated/prisma/client';
import { NotificationType } from '../../generated/prisma/enums';
import { EmailService } from '../messaging/email.service';
import { PushService } from '../messaging/push.service';
import { SmsService } from '../messaging/sms.service';
import { PrismaService } from '../prisma/prisma.service';
import { EnqueueNotificationDto } from './dto/enqueue-notification.dto';

const MAX_DELIVERY_ATTEMPTS = 3;

type PreferenceSnapshot = {
  pushEnabled: boolean;
  emailEnabled: boolean;
  smsEnabled: boolean;
  inAppEnabled: boolean;
  quranReminders: boolean;
  memorizationReminders: boolean;
  khatmahReminders: boolean;
  securityAlerts: boolean;
  announcements: boolean;
  quietHoursEnabled: boolean;
  quietHoursStart: Date | null;
  quietHoursEnd: Date | null;
};

@Injectable()
export class NotificationDeliveryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly email: EmailService,
    private readonly sms: SmsService,
    private readonly push: PushService,
  ) {}

  async enqueue(dto: EnqueueNotificationDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: dto.userId },
      select: {
        id: true,
        email: true,
        phone: true,
        timezone: true,
        notificationPreference: true,
        devices: {
          where: {
            isActive: true,
            revokedAt: null,
            pushToken: { not: null },
          },
          select: { id: true, pushToken: true },
        },
      },
    });
    if (!user) throw new NotFoundException('Notification user not found');

    const preferences = this.preferenceSnapshot(user.notificationPreference);
    if (!this.categoryEnabled(dto.type, preferences)) {
      return { suppressed: true, reason: 'CATEGORY_DISABLED' };
    }

    const now = new Date();
    const deliveries: Prisma.NotificationDeliveryCreateWithoutNotificationInput[] = [];

    if (preferences.inAppEnabled) {
      deliveries.push({
        channel: 'IN_APP',
        provider: 'database',
        status: 'DELIVERED',
        attemptCount: 1,
        sentAt: now,
        deliveredAt: now,
      });
    }
    if (preferences.emailEnabled && user.email) {
      deliveries.push({ channel: 'EMAIL', status: 'PENDING' });
    }
    if (preferences.smsEnabled && user.phone) {
      deliveries.push({ channel: 'SMS', status: 'PENDING' });
    }
    if (preferences.pushEnabled) {
      for (const device of user.devices) {
        if (!device.pushToken) continue;
        deliveries.push({
          channel: 'PUSH',
          status: 'PENDING',
          device: { connect: { id: device.id } },
        });
      }
    }

    if (deliveries.length === 0) {
      return { suppressed: true, reason: 'ALL_CHANNELS_DISABLED' };
    }

    const notification = await this.prisma.notification.create({
      data: {
        publicId: this.publicId('not'),
        userId: user.id,
        type: dto.type,
        priority: dto.priority ?? 'NORMAL',
        title: dto.title.trim(),
        body: dto.body.trim(),
        actionUrl: dto.actionUrl?.trim(),
        actionData: dto.actionData as Prisma.InputJsonValue | undefined,
        deliveries: { create: deliveries },
      },
      include: { deliveries: true },
    });

    return {
      suppressed: false,
      notificationId: notification.id,
      publicId: notification.publicId,
      deliveries: notification.deliveries.map((delivery) => ({
        id: delivery.id,
        channel: delivery.channel,
        status: delivery.status,
      })),
    };
  }

  async processPending(limit = 50) {
    const pending = await this.prisma.notificationDelivery.findMany({
      where: {
        status: { in: ['PENDING', 'RETRY'] },
        attemptCount: { lt: MAX_DELIVERY_ATTEMPTS },
      },
      orderBy: { createdAt: 'asc' },
      take: Math.min(Math.max(limit, 1), 100),
      include: {
        device: true,
        notification: {
          include: {
            user: { include: { notificationPreference: true } },
          },
        },
      },
    });

    const result = { selected: pending.length, sent: 0, failed: 0, deferred: 0 };

    for (const delivery of pending) {
      const notification = delivery.notification;
      const user = notification.user;
      const preferences = this.preferenceSnapshot(user.notificationPreference);
      const actionData = this.jsonObject(notification.actionData);

      if (
        this.isQuietHours(
          preferences,
          user.timezone,
          notification.type,
          new Date(),
          actionData,
        )
      ) {
        result.deferred += 1;
        continue;
      }

      try {
        const provider = await this.deliver({
          channel: delivery.channel,
          email: user.email,
          phone: user.phone,
          pushToken: delivery.device?.pushToken,
          title: notification.title,
          body: notification.body,
          actionUrl: notification.actionUrl,
          actionData,
        });
        const deliveredAt = new Date();
        await this.prisma.notificationDelivery.update({
          where: { id: delivery.id },
          data: {
            provider,
            status: 'DELIVERED',
            attemptCount: { increment: 1 },
            sentAt: deliveredAt,
            deliveredAt,
            failedAt: null,
            failureReason: null,
          },
        });
        result.sent += 1;
      } catch (error) {
        const nextAttempts = delivery.attemptCount + 1;
        await this.prisma.notificationDelivery.update({
          where: { id: delivery.id },
          data: {
            status: nextAttempts >= MAX_DELIVERY_ATTEMPTS ? 'FAILED' : 'RETRY',
            attemptCount: nextAttempts,
            failedAt: new Date(),
            failureReason: this.errorMessage(error),
          },
        });
        result.failed += 1;
      }
    }

    return result;
  }

  deliveries(notificationId: string) {
    return this.prisma.notificationDelivery.findMany({
      where: { notificationId },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        channel: true,
        provider: true,
        status: true,
        attemptCount: true,
        sentAt: true,
        deliveredAt: true,
        failedAt: true,
        failureReason: true,
        deviceId: true,
      },
    });
  }

  private async deliver(input: {
    channel: string;
    email: string | null;
    phone: string | null;
    pushToken: string | null | undefined;
    title: string;
    body: string;
    actionUrl: string | null;
    actionData?: Record<string, unknown>;
  }): Promise<string> {
    if (input.channel === 'EMAIL') {
      if (!input.email) throw new Error('Email address is unavailable');
      await this.email.send(input.email, input.title, input.body);
      return 'smtp';
    }
    if (input.channel === 'SMS') {
      if (!input.phone) throw new Error('Phone number is unavailable');
      await this.sms.send(input.phone, `${input.title}\n${input.body}`);
      return 'sms-webhook';
    }
    if (input.channel === 'PUSH') {
      if (!input.pushToken) throw new Error('Push token is unavailable');
      await this.push.send({
        token: input.pushToken,
        title: input.title,
        body: input.body,
        actionUrl: input.actionUrl ?? undefined,
        data: input.actionData,
      });
      return 'push-webhook';
    }
    throw new Error(`Unsupported delivery channel: ${input.channel}`);
  }

  private categoryEnabled(
    type: NotificationType,
    preferences: PreferenceSnapshot,
  ): boolean {
    switch (type) {
      case 'SECURITY':
        return preferences.securityAlerts;
      case 'QURAN':
        return preferences.quranReminders;
      case 'MEMORIZATION':
        return preferences.memorizationReminders;
      case 'KHATMAH':
        return preferences.khatmahReminders;
      case 'ANNOUNCEMENT':
        return preferences.announcements;
      default:
        return true;
    }
  }

  private isQuietHours(
    preferences: PreferenceSnapshot,
    timezone: string,
    type: NotificationType,
    now: Date,
    actionData?: Record<string, unknown>,
  ): boolean {
    const isTrustedPrayerBypass =
      type === 'REMINDER' &&
      actionData?.category === 'PRAYER' &&
      actionData.bypassQuietHours === true;

    if (
      isTrustedPrayerBypass ||
      type === 'SECURITY' ||
      !preferences.quietHoursEnabled ||
      !preferences.quietHoursStart ||
      !preferences.quietHoursEnd
    ) {
      return false;
    }

    const current = this.localMinutes(now, timezone);
    const start =
      preferences.quietHoursStart.getUTCHours() * 60 +
      preferences.quietHoursStart.getUTCMinutes();
    const end =
      preferences.quietHoursEnd.getUTCHours() * 60 +
      preferences.quietHoursEnd.getUTCMinutes();

    if (start === end) return true;
    return start < end
      ? current >= start && current < end
      : current >= start || current < end;
  }

  private localMinutes(date: Date, timezone: string): number {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: timezone,
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(date);
    const hour = Number(parts.find((part) => part.type === 'hour')?.value ?? 0);
    const minute = Number(parts.find((part) => part.type === 'minute')?.value ?? 0);
    return hour * 60 + minute;
  }

  private preferenceSnapshot(
    value: Partial<PreferenceSnapshot> | null,
  ): PreferenceSnapshot {
    return {
      pushEnabled: value?.pushEnabled ?? true,
      emailEnabled: value?.emailEnabled ?? true,
      smsEnabled: value?.smsEnabled ?? false,
      inAppEnabled: value?.inAppEnabled ?? true,
      quranReminders: value?.quranReminders ?? true,
      memorizationReminders: value?.memorizationReminders ?? true,
      khatmahReminders: value?.khatmahReminders ?? true,
      securityAlerts: value?.securityAlerts ?? true,
      announcements: value?.announcements ?? true,
      quietHoursEnabled: value?.quietHoursEnabled ?? false,
      quietHoursStart: value?.quietHoursStart ?? null,
      quietHoursEnd: value?.quietHoursEnd ?? null,
    };
  }

  private jsonObject(
    value: Prisma.JsonValue | null,
  ): Record<string, unknown> | undefined {
    if (!value || Array.isArray(value) || typeof value !== 'object') return undefined;
    return value as Record<string, unknown>;
  }

  private errorMessage(error: unknown): string {
    return (error instanceof Error ? error.message : 'Unknown delivery failure').slice(0, 1000);
  }

  private publicId(prefix: string): string {
    return `${prefix}_${randomBytes(8).toString('hex')}`.slice(0, 20);
  }
}
