import { Injectable } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';

export interface AuditEntry {
  actorId?: string;
  module: string;
  action: string;
  entityType: string;
  entityId?: string;
  oldValues?: object;
  newValues?: object;
  metadata?: object;
  ipAddress?: string;
  userAgent?: string;
  source?: string;
}

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  write(entry: AuditEntry) {
    return this.prisma.auditLog.create({
      data: {
        publicId: `aud_${randomBytes(8).toString('hex')}`.slice(0, 20),
        actorId: entry.actorId,
        module: entry.module,
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId,
        oldValues: entry.oldValues,
        newValues: entry.newValues,
        metadata: entry.metadata,
        ipAddress: entry.ipAddress,
        userAgent: entry.userAgent,
        source: entry.source ?? 'API',
      },
    });
  }

  list(limit = 50) {
    return this.prisma.auditLog.findMany({
      take: Math.min(Math.max(limit, 1), 100),
      orderBy: { occurredAt: 'desc' },
      include: {
        actor: {
          select: {
            publicId: true,
            email: true,
            profile: { select: { fullName: true } },
          },
        },
      },
    });
  }
}
