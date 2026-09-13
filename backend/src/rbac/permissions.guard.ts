import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { AuthenticatedRequest } from '../auth/jwt-auth.guard';
import { PrismaService } from '../prisma/prisma.service';
import { PERMISSIONS_KEY } from './permissions.decorator';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required?.length) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const roles = await this.prisma.userRole.findMany({
      where: {
        userId: request.auth.sub,
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
        role: { isActive: true },
      },
      select: {
        role: {
          select: {
            code: true,
            permissions: {
              select: { permission: { select: { code: true } } },
            },
          },
        },
      },
    });

    const granted = new Set(
      roles.flatMap((entry) =>
        entry.role.permissions.map((item) => item.permission.code),
      ),
    );

    if (!required.every((permission) => granted.has(permission))) {
      throw new ForbiddenException('Insufficient permissions');
    }

    const isPlatformAdmin = roles.some(
      (entry) => entry.role.code === 'PLATFORM_ADMIN',
    );
    if (isPlatformAdmin) {
      const twoFactor = await this.prisma.twoFactorAuthentication.findUnique({
        where: { userId: request.auth.sub },
        select: { isEnabled: true },
      });
      if (!twoFactor?.isEnabled) {
        throw new ForbiddenException(
          'Two-factor authentication is required for platform administration',
        );
      }
    }

    return true;
  }
}
