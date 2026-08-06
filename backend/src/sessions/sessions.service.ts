import { Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDeviceDto } from './dto/register-device.dto';

@Injectable()
export class SessionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async overview(userId: string) {
    const now = new Date();
    const [user, activeSessions, activeDevices, trustedDevices] =
      await Promise.all([
        this.prisma.user.findUnique({
          where: { id: userId },
          select: {
            emailVerifiedAt: true,
            phoneVerifiedAt: true,
            lastLoginAt: true,
            passwordChangedAt: true,
            lockedUntil: true,
            twoFactorAuthentication: {
              select: { isEnabled: true, enabledAt: true, lastUsedAt: true },
            },
          },
        }),
        this.prisma.userSession.count({
          where: {
            userId,
            status: 'ACTIVE',
            refreshExpiresAt: { gt: now },
          },
        }),
        this.prisma.userDevice.count({
          where: { userId, isActive: true },
        }),
        this.prisma.userDevice.count({
          where: { userId, isActive: true, isTrusted: true },
        }),
      ]);

    if (!user) throw new NotFoundException('User not found');

    return {
      emailVerified: Boolean(user.emailVerifiedAt),
      phoneVerified: Boolean(user.phoneVerifiedAt),
      twoFactorEnabled:
        user.twoFactorAuthentication?.isEnabled ?? false,
      twoFactorEnabledAt:
        user.twoFactorAuthentication?.enabledAt ?? null,
      twoFactorLastUsedAt:
        user.twoFactorAuthentication?.lastUsedAt ?? null,
      lastLoginAt: user.lastLoginAt,
      passwordChangedAt: user.passwordChangedAt,
      lockedUntil: user.lockedUntil,
      activeSessions,
      activeDevices,
      trustedDevices,
    };
  }

  async sessions(userId: string, currentSessionId: string) {
    const sessions = await this.prisma.userSession.findMany({
      where: { userId },
      select: {
        id: true,
        publicId: true,
        status: true,
        ipAddress: true,
        userAgent: true,
        issuedAt: true,
        expiresAt: true,
        refreshExpiresAt: true,
        lastActivityAt: true,
        revokedAt: true,
        revokeReason: true,
        device: {
          select: {
            id: true,
            publicId: true,
            platform: true,
            deviceName: true,
            deviceModel: true,
            operatingSystem: true,
            osVersion: true,
            appVersion: true,
            isTrusted: true,
            isActive: true,
            lastSeenAt: true,
          },
        },
      },
      orderBy: { lastActivityAt: 'desc' },
    });

    return sessions.map((session) => ({
      ...session,
      isCurrent: session.id === currentSessionId,
    }));
  }

  async revokeSession(userId: string, sessionId: string) {
    const result = await this.prisma.userSession.updateMany({
      where: { id: sessionId, userId, status: 'ACTIVE' },
      data: {
        status: 'REVOKED',
        revokedAt: new Date(),
        revokeReason: 'USER_REVOKED',
      },
    });

    if (result.count === 0) {
      throw new NotFoundException('Active session not found');
    }

    await this.audit.write({
      actorId: userId,
      module: 'SECURITY',
      action: 'SESSION_REVOKED',
      entityType: 'UserSession',
      entityId: sessionId,
    });

    return { sessionId, revoked: true };
  }

  async revokeOtherSessions(userId: string, currentSessionId: string) {
    const result = await this.prisma.userSession.updateMany({
      where: {
        userId,
        id: { not: currentSessionId },
        status: 'ACTIVE',
      },
      data: {
        status: 'REVOKED',
        revokedAt: new Date(),
        revokeReason: 'REVOKE_OTHERS',
      },
    });

    await this.audit.write({
      actorId: userId,
      module: 'SECURITY',
      action: 'OTHER_SESSIONS_REVOKED',
      entityType: 'User',
      entityId: userId,
      metadata: { revokedCount: result.count },
    });

    return { revoked: result.count };
  }

  async devices(userId: string, currentSessionId: string) {
    const devices = await this.prisma.userDevice.findMany({
      where: { userId },
      select: {
        id: true,
        publicId: true,
        platform: true,
        deviceName: true,
        deviceModel: true,
        operatingSystem: true,
        osVersion: true,
        appVersion: true,
        isTrusted: true,
        isActive: true,
        lastIpAddress: true,
        lastSeenAt: true,
        createdAt: true,
        updatedAt: true,
        revokedAt: true,
        sessions: {
          where: { id: currentSessionId, status: 'ACTIVE' },
          select: { id: true },
        },
      },
      orderBy: [{ isActive: 'desc' }, { lastSeenAt: 'desc' }],
    });

    return devices.map(({ sessions, ...device }) => ({
      ...device,
      isCurrent: sessions.length > 0,
    }));
  }

  async registerDevice(
    userId: string,
    currentSessionId: string,
    dto: RegisterDeviceDto,
  ) {
    const device = await this.prisma.$transaction(async (tx) => {
      const updateData = {
        platform: dto.platform,
        deviceName: dto.deviceName,
        deviceModel: dto.deviceModel,
        operatingSystem: dto.operatingSystem,
        osVersion: dto.osVersion,
        appVersion: dto.appVersion,
        pushToken: dto.pushToken,
        isTrusted: dto.isTrusted ?? false,
        isActive: true,
        revokedAt: null,
        lastSeenAt: new Date(),
      };

      const createData = {
        publicId: this.publicId('dev'),
        userId,
        platform: dto.platform,
        deviceName: dto.deviceName,
        deviceModel: dto.deviceModel,
        operatingSystem: dto.operatingSystem,
        osVersion: dto.osVersion,
        appVersion: dto.appVersion,
        deviceFingerprint: dto.deviceFingerprint,
        pushToken: dto.pushToken,
        isTrusted: dto.isTrusted ?? false,
        isActive: true,
        lastSeenAt: new Date(),
      };

      const saved = dto.deviceFingerprint
        ? await tx.userDevice.upsert({
            where: {
              userId_deviceFingerprint: {
                userId,
                deviceFingerprint: dto.deviceFingerprint,
              },
            },
            create: createData,
            update: updateData,
          })
        : await tx.userDevice.create({ data: createData });

      await tx.userSession.updateMany({
        where: { id: currentSessionId, userId, status: 'ACTIVE' },
        data: { deviceId: saved.id },
      });

      return saved;
    });

    await this.audit.write({
      actorId: userId,
      module: 'SECURITY',
      action: 'DEVICE_REGISTERED',
      entityType: 'UserDevice',
      entityId: device.id,
      metadata: {
        platform: device.platform,
        isTrusted: device.isTrusted,
      },
    });

    return {
      id: device.id,
      publicId: device.publicId,
      platform: device.platform,
      deviceName: device.deviceName,
      deviceModel: device.deviceModel,
      operatingSystem: device.operatingSystem,
      osVersion: device.osVersion,
      appVersion: device.appVersion,
      isTrusted: device.isTrusted,
      isActive: device.isActive,
      lastSeenAt: device.lastSeenAt,
      isCurrent: true,
    };
  }

  async updateDeviceTrust(
    userId: string,
    deviceId: string,
    isTrusted: boolean,
  ) {
    const device = await this.prisma.userDevice.findFirst({
      where: { id: deviceId, userId, isActive: true },
      select: { id: true, isTrusted: true },
    });

    if (!device) throw new NotFoundException('Active device not found');

    const updated = await this.prisma.userDevice.update({
      where: { id: device.id },
      data: { isTrusted },
      select: {
        id: true,
        publicId: true,
        isTrusted: true,
        isActive: true,
        updatedAt: true,
      },
    });

    await this.audit.write({
      actorId: userId,
      module: 'SECURITY',
      action: isTrusted ? 'DEVICE_TRUSTED' : 'DEVICE_UNTRUSTED',
      entityType: 'UserDevice',
      entityId: device.id,
      oldValues: { isTrusted: device.isTrusted },
      newValues: { isTrusted },
    });

    return updated;
  }

  async revokeDevice(userId: string, deviceId: string) {
    const device = await this.prisma.userDevice.findFirst({
      where: { id: deviceId, userId },
    });

    if (!device) {
      throw new NotFoundException('Device not found');
    }

    const [, sessions] = await this.prisma.$transaction([
      this.prisma.userDevice.update({
        where: { id: deviceId },
        data: {
          isActive: false,
          isTrusted: false,
          revokedAt: new Date(),
          pushToken: null,
        },
      }),
      this.prisma.userSession.updateMany({
        where: { userId, deviceId, status: 'ACTIVE' },
        data: {
          status: 'REVOKED',
          revokedAt: new Date(),
          revokeReason: 'DEVICE_REVOKED',
        },
      }),
    ]);

    await this.audit.write({
      actorId: userId,
      module: 'SECURITY',
      action: 'DEVICE_REVOKED',
      entityType: 'UserDevice',
      entityId: deviceId,
      metadata: { revokedSessions: sessions.count },
    });

    return {
      deviceId,
      revoked: true,
      revokedSessions: sessions.count,
    };
  }

  private publicId(prefix: string): string {
    return `${prefix}_${randomBytes(8).toString('hex')}`.slice(0, 20);
  }
}
