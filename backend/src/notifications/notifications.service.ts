import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateNotificationPreferencesDto } from './dto/update-notification-preferences.dto';

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  list(userId: string, unreadOnly = false) {
    return this.prisma.notification.findMany({
      where: { userId, deletedAt: null, isArchived: false, ...(unreadOnly ? { isRead: false } : {}) },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async unreadCount(userId: string) {
    const count = await this.prisma.notification.count({
      where: { userId, deletedAt: null, isArchived: false, isRead: false },
    });
    return { count };
  }

  async markRead(userId: string, id: string) {
    const result = await this.prisma.notification.updateMany({
      where: { id, userId, deletedAt: null },
      data: { isRead: true, readAt: new Date() },
    });
    if (result.count === 0) throw new NotFoundException('Notification not found');
    return { id, isRead: true };
  }

  async markAllRead(userId: string) {
    const result = await this.prisma.notification.updateMany({
      where: { userId, deletedAt: null, isArchived: false, isRead: false },
      data: { isRead: true, readAt: new Date() },
    });
    return { updated: result.count };
  }

  async archive(userId: string, id: string) {
    const result = await this.prisma.notification.updateMany({
      where: { id, userId, deletedAt: null },
      data: { isArchived: true, archivedAt: new Date() },
    });
    if (result.count === 0) throw new NotFoundException('Notification not found');
    return { id, isArchived: true };
  }

  preferences(userId: string) {
    return this.prisma.notificationPreference.upsert({
      where: { userId },
      create: { userId },
      update: {},
    });
  }

  updatePreferences(userId: string, dto: UpdateNotificationPreferencesDto) {
    const { quietHoursStart, quietHoursEnd, ...rest } = dto;
    return this.prisma.notificationPreference.upsert({
      where: { userId },
      create: {
        userId,
        ...rest,
        quietHoursStart: quietHoursStart ? this.timeValue(quietHoursStart) : undefined,
        quietHoursEnd: quietHoursEnd ? this.timeValue(quietHoursEnd) : undefined,
      },
      update: {
        ...rest,
        quietHoursStart: quietHoursStart ? this.timeValue(quietHoursStart) : undefined,
        quietHoursEnd: quietHoursEnd ? this.timeValue(quietHoursEnd) : undefined,
      },
    });
  }

  private timeValue(value: string): Date {
    return new Date(`1970-01-01T${value}:00.000Z`);
  }
}
