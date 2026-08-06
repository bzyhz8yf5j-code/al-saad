import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client';
import { randomBytes } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDeviceDto } from './dto/register-device.dto';

@Injectable()
export class SessionsService {
  constructor(private readonly prisma: PrismaService) {}

  sessions(userId: string) {
    return this.prisma.userSession.findMany({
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
        device: true,
      },
      orderBy: { lastActivityAt: 'desc' },
    });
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

    return { revoked: result.count };
  }

  devices(userId: string) {
    return this.prisma.userDevice.findMany({
      where: { userId },
      orderBy: { lastSeenAt: 'desc' },
    });
  }

  registerDevice(userId: string, dto: RegisterDeviceDto) {
    const updateData: Prisma.UserDeviceUncheckedUpdateInput = {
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

    const createData: Prisma.UserDeviceUncheckedCreateInput = {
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

    if (dto.deviceFingerprint) {
      return this.prisma.userDevice.upsert({
        where: {
          userId_deviceFingerprint: {
            userId,
            deviceFingerprint: dto.deviceFingerprint,
          },
        },
        create: createData,
        update: updateData,
      });
    }

    return this.prisma.userDevice.create({ data: createData });
  }

  async revokeDevice(userId: string, deviceId: string) {
    const device = await this.prisma.userDevice.findFirst({
      where: { id: deviceId, userId },
    });

    if (!device) {
      throw new NotFoundException('Device not found');
    }

    await this.prisma.$transaction([
      this.prisma.userDevice.update({
        where: { id: deviceId },
        data: {
          isActive: false,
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

    return { deviceId, revoked: true };
  }

  private publicId(prefix: string): string {
    return `${prefix}_${randomBytes(8).toString('hex')}`.slice(0, 20);
  }
}
