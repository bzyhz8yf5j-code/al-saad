import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { ListUsersQueryDto } from './dto/list-users-query.dto';
import {
  type AssignableSupervisionRole,
  UpdateUserRoleDto,
} from './dto/update-user-role.dto';
import { UpdateUserStatusDto } from './dto/update-user-status.dto';

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async dashboard() {
    const [
      users,
      activeUsers,
      suspendedUsers,
      pendingUsers,
      blockedUsers,
      deactivatedUsers,
      sessions,
      auditLogs,
      platformAdmins,
      moderationReviewers,
    ] = await this.prisma.$transaction([
      this.prisma.user.count({ where: { deletedAt: null } }),
      this.prisma.user.count({ where: { status: 'ACTIVE', deletedAt: null } }),
      this.prisma.user.count({ where: { status: 'SUSPENDED', deletedAt: null } }),
      this.prisma.user.count({ where: { status: 'PENDING', deletedAt: null } }),
      this.prisma.user.count({ where: { status: 'BLOCKED', deletedAt: null } }),
      this.prisma.user.count({ where: { status: 'DEACTIVATED', deletedAt: null } }),
      this.prisma.userSession.count({ where: { status: 'ACTIVE' } }),
      this.prisma.auditLog.count(),
      this.prisma.userRole.count({
        where: {
          role: { code: 'PLATFORM_ADMIN', isActive: true },
          user: { status: 'ACTIVE', deletedAt: null },
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
        },
      }),
      this.prisma.userRole.count({
        where: {
          role: { code: 'MODERATION_REVIEWER', isActive: true },
          user: { status: 'ACTIVE', deletedAt: null },
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
        },
      }),
    ]);

    return {
      users,
      activeUsers,
      suspendedUsers,
      pendingUsers,
      blockedUsers,
      deactivatedUsers,
      activeSessions: sessions,
      auditLogs,
      platformAdmins,
      moderationReviewers,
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
                username: {
                  contains: search,
                  mode: 'insensitive',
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
              {
                profile: {
                  is: {
                    displayName: {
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
          username: true,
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
            where: {
              OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
              role: { isActive: true },
            },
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

  async listRoles() {
    const roles = await this.prisma.role.findMany({
      where: {
        isActive: true,
        code: { in: ['PLATFORM_ADMIN', 'MODERATION_REVIEWER'] },
      },
      orderBy: { code: 'asc' },
      select: {
        code: true,
        nameAr: true,
        nameEn: true,
        description: true,
        isSystem: true,
        _count: {
          select: {
            users: true,
            permissions: true,
          },
        },
      },
    });

    return roles.map((role) => ({
      code: role.code,
      nameAr: role.nameAr,
      nameEn: role.nameEn,
      description: role.description,
      isSystem: role.isSystem,
      users: role._count.users,
      permissions: role._count.permissions,
    }));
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

  async updateUserRole(
    userId: string,
    dto: UpdateUserRoleDto,
    actorId: string,
  ) {
    const [user, role] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          publicId: true,
          status: true,
          deletedAt: true,
        },
      }),
      this.prisma.role.findFirst({
        where: {
          code: dto.roleCode,
          isActive: true,
        },
        select: {
          id: true,
          code: true,
          nameAr: true,
        },
      }),
    ]);

    if (!user || user.deletedAt) {
      throw new NotFoundException('User not found');
    }
    if (!role) {
      throw new NotFoundException('Role not found');
    }
    if (dto.assigned && user.status !== 'ACTIVE') {
      throw new BadRequestException(
        'Supervision roles can only be assigned to active accounts',
      );
    }

    const existing = await this.prisma.userRole.findUnique({
      where: {
        userId_roleId: {
          userId: user.id,
          roleId: role.id,
        },
      },
      select: {
        userId: true,
        roleId: true,
        expiresAt: true,
      },
    });

    if (!dto.assigned && dto.roleCode === 'PLATFORM_ADMIN') {
      if (user.id === actorId) {
        throw new BadRequestException(
          'A platform administrator cannot remove their own primary access',
        );
      }
      const activeAdmins = await this.activeRoleCount('PLATFORM_ADMIN');
      if (existing && activeAdmins <= 1) {
        throw new BadRequestException(
          'At least one active platform administrator must remain',
        );
      }
    }

    if (dto.assigned) {
      await this.prisma.userRole.upsert({
        where: {
          userId_roleId: {
            userId: user.id,
            roleId: role.id,
          },
        },
        create: {
          userId: user.id,
          roleId: role.id,
          assignedBy: actorId,
        },
        update: {
          assignedBy: actorId,
          assignedAt: new Date(),
          expiresAt: null,
        },
      });
    } else if (existing) {
      await this.prisma.userRole.delete({
        where: {
          userId_roleId: {
            userId: user.id,
            roleId: role.id,
          },
        },
      });
    }

    await this.audit.write({
      actorId,
      module: 'rbac',
      action: dto.assigned ? 'role.assign' : 'role.remove',
      entityType: 'User',
      entityId: user.id,
      oldValues: { roleCode: dto.roleCode, assigned: Boolean(existing) },
      newValues: { roleCode: dto.roleCode, assigned: dto.assigned },
      metadata: dto.reason ? { reason: dto.reason } : undefined,
    });

    return this.userRoleSnapshot(user.id);
  }

  listAuditLogs(limit = 50) {
    return this.audit.list(limit);
  }

  private activeRoleCount(roleCode: AssignableSupervisionRole) {
    return this.prisma.userRole.count({
      where: {
        role: { code: roleCode, isActive: true },
        user: { status: 'ACTIVE', deletedAt: null },
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
    });
  }

  private async userRoleSnapshot(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        publicId: true,
        roles: {
          where: {
            OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
            role: { isActive: true },
          },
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
    });

    if (!user) throw new NotFoundException('User not found');
    return {
      id: user.id,
      publicId: user.publicId,
      roles: user.roles.map((entry) => entry.role),
    };
  }
}
