import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class RbacService {
  constructor(private readonly prisma: PrismaService) {}

  listRoles() {
    return this.prisma.role.findMany({
      where: { isActive: true },
      orderBy: { code: 'asc' },
      include: {
        permissions: {
          include: { permission: true },
        },
      },
    });
  }

  listPermissions() {
    return this.prisma.permission.findMany({
      orderBy: [{ module: 'asc' }, { code: 'asc' }],
    });
  }

  async assignRole(userId: string, roleCode: string, assignedBy?: string) {
    const role = await this.prisma.role.findUnique({ where: { code: roleCode } });
    if (!role || !role.isActive) throw new NotFoundException('Role not found');

    return this.prisma.userRole.upsert({
      where: { userId_roleId: { userId, roleId: role.id } },
      create: { userId, roleId: role.id, assignedBy },
      update: { assignedBy, assignedAt: new Date(), expiresAt: null },
    });
  }
}
