import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateNotificationPreferencesDto } from './dto/update-notification-preferences.dto';

@Injectable()
export class NotificationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  list(userId: string, unreadOnly = false) {
    return this.prisma.notification.findMany({
      where: {
        userId,
        deletedAt: null,
        isArchived: false,
        ...(unreadOnly ? { isRead: false } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async unreadCount(userId: string) {
    const count = await this.prisma.notification.count({
      where: {
        userId,
        deletedAt: null,
        isArchived: false,
        isRead: false,
      },
    });
    return { count };
  }

  async markRead(userId: string, id: string) {
    const result = await this.prisma.notification.updateMany({
      where: { id, userId, deletedAt: null },
      data: { isRead: true, readAt: new Date() },
    });
    if (result.count === 0) {
      throw new NotFoundException('Notification not found');
    }
    return { id, isRead: true };
  }

  async markAllRead(userId: string) {
    const result = await this.prisma.notification.updateMany({
      where: {
        userId,
        deletedAt: null,
        isArchived: false,
        isRead: false,
      },
      data: { isRead: true, readAt: new Date() },
    });
    return { updated: result.count };
  }

  async archive(userId: string, id: string) {
    const result = await this.prisma.notification.updateMany({
      where: { id, userId, deletedAt: null },
      data: { isArchived: true, archivedAt: new Date() },
    });
    if (result.count === 0) {
      throw new NotFoundException('Notification not found');
    }
    return { id, isArchived: true };
  }

  preferences(userId: string) {
    return this.prisma.notificationPreference.upsert({
      where: { userId },
      create: { userId },
      update: {},
    });
  }

  async updatePreferences(
    userId: string,
    dto: UpdateNotificationPreferencesDto,
  ) {
    const current = await this.prisma.notificationPreference.upsert({
      where: { userId },
      create: { userId },
      update: {},
    });

    const {
      quietHoursStart,
      quietHoursEnd,
      quietHoursEnabled,
      ...rest
    } = dto;

    const nextQuietHoursStart =
      quietHoursStart !== undefined
        ? this.timeValue(quietHoursStart)
        : current.quietHoursStart;
    const nextQuietHoursEnd =
      quietHoursEnd !== undefined
        ? this.timeValue(quietHoursEnd)
        : current.quietHoursEnd;
    const nextQuietHoursEnabled =
      quietHoursEnabled ?? current.quietHoursEnabled;

    if (
      nextQuietHoursEnabled &&
      (!nextQuietHoursStart || !nextQuietHoursEnd)
    ) {
      throw new BadRequestException(
        'Quiet hours require both start and end times',
      );
    }

    const updated = await this.prisma.notificationPreference.update({
      where: { userId },
      data: {
        ...rest,
        quietHoursEnabled: nextQuietHoursEnabled,
        quietHoursStart: nextQuietHoursStart,
        quietHoursEnd: nextQuietHoursEnd,
      },
    });

    await this.audit.write({
      actorId: userId,
      module: 'NOTIFICATIONS',
      action: 'PREFERENCES_UPDATED',
      entityType: 'NotificationPreference',
      entityId: updated.id,
      oldValues: {
        pushEnabled: current.pushEnabled,
        emailEnabled: current.emailEnabled,
        smsEnabled: current.smsEnabled,
        inAppEnabled: current.inAppEnabled,
        securityAlerts: current.securityAlerts,
        quietHoursEnabled: current.quietHoursEnabled,
        quietHoursStart: current.quietHoursStart?.toISOString() ?? null,
        quietHoursEnd: current.quietHoursEnd?.toISOString() ?? null,
      },
      newValues: {
        pushEnabled: updated.pushEnabled,
        emailEnabled: updated.emailEnabled,
        smsEnabled: updated.smsEnabled,
        inAppEnabled: updated.inAppEnabled,
        securityAlerts: updated.securityAlerts,
        quietHoursEnabled: updated.quietHoursEnabled,
        quietHoursStart: updated.quietHoursStart?.toISOString() ?? null,
        quietHoursEnd: updated.quietHoursEnd?.toISOString() ?? null,
      },
    });

    return updated;
  }

  private timeValue(value: string): Date {
    return new Date(`1970-01-01T${value}:00.000Z`);
  }
}
