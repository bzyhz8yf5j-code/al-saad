import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { ListUsersQueryDto } from './dto/list-users-query.dto';
import { UpdateUserStatusDto } from './dto/update-user-status.dto';

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async dashboard() {
    const [users, activeUsers, suspendedUsers, sessions, auditLogs] =
      await this.prisma.$transaction([
        this.prisma.user.count({ where: { deletedAt: null } }),
        this.prisma.user.count({
          where: { status: 'ACTIVE', deletedAt: null },
        }),
        this.prisma.user.count({
          where: { status: 'SUSPENDED', deletedAt: null },
        }),
        this.prisma.userSession.count({ where: { status: 'ACTIVE' } }),
        this.prisma.auditLog.count(),
      ]);

    return {
      users,
      activeUsers,
      suspendedUsers,
      activeSessions: sessions,
      auditLogs,
    };
  }

  async listUsers(query: ListUsersQueryDto) {
    const skip = (query.page - 1) * query.limit;
    const search = query.search?.trim();

    const where: Prisma.UserWhereInput = {
      deletedAt: null,
      ...(query.status ? { status: query.status } : {}),
      ...(search
        ? {
            OR: [
              {
                email: {
                  contains: search,
                  mode: 'insensitive',
                },
              },
              {
                phone: {
                  contains: search,
                },
              },
              {
                profile: {
                  is: {
                    fullName: {
                      contains: search,
                      mode: 'insensitive',
                    },
                  },
                },
              },
            ],
          }
        : {}),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          publicId: true,
          email: true,
          phone: true,
          status: true,
          createdAt: true,
          lastLoginAt: true,
          profile: {
            select: {
              fullName: true,
              displayName: true,
              gender: true,
              countryCode: true,
              city: true,
            },
          },
          roles: {
            select: {
              role: {
                select: {
                  code: true,
                  nameAr: true,
                },
              },
            },
          },
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      items: items.map((item) => ({
        ...item,
        roles: item.roles.map((entry) => entry.role),
      })),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        pages: Math.ceil(total / query.limit),
      },
    };
  }

  async updateUserStatus(
    userId: string,
    dto: UpdateUserStatusDto,
    actorId: string,
  ) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        status: true,
        publicId: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.id === actorId && dto.status !== 'ACTIVE') {
      throw new BadRequestException(
        'A supervision account cannot disable its own access',
      );
    }

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: {
        status: dto.status,
        deletedAt: null,
        lockedUntil: null,
      },
      select: {
        id: true,
        publicId: true,
        status: true,
        updatedAt: true,
      },
    });

    await this.audit.write({
      actorId,
      module: 'users',
      action: 'status.update',
      entityType: 'User',
      entityId: user.id,
      oldValues: { status: user.status },
      newValues: { status: dto.status },
      metadata: dto.reason ? { reason: dto.reason } : undefined,
    });

    return updated;
  }

  listAuditLogs(limit = 50) {
    return this.audit.list(limit);
  }
}
