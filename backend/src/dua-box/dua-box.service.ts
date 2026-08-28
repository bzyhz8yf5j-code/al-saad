import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateDuaRequestDto } from './dto/create-dua-request.dto';
import type { MemberDuaRequestStatus } from './dto/update-dua-request-status.dto';

type DuaRow = {
  id: string;
  publicId: string;
  authorId: string;
  category: string;
  visibility: string;
  body: string;
  isAnonymous: boolean;
  status: string;
  answeredAt: Date | null;
  closedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  author: {
    profile: {
      displayName: string | null;
    } | null;
  };
  prayers: Array<{ userId: string }>;
  _count: { prayers: number };
};

@Injectable()
export class DuaBoxService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async create(authorId: string, dto: CreateDuaRequestDto) {
    await this.assertCreateAllowed(authorId);
    const visibility = dto.visibility;
    const request = await this.prisma.duaRequest.create({
      data: {
        publicId: this.publicId(),
        authorId,
        category: dto.category,
        visibility,
        body: dto.body.trim(),
        isAnonymous: visibility === 'MEMBERS' && Boolean(dto.isAnonymous),
      },
      select: this.rowSelect(authorId),
    });

    await this.audit.write({
      actorId: authorId,
      module: 'DUA_BOX',
      action: 'DUA_REQUEST_CREATED',
      entityType: 'DuaRequest',
      entityId: request.id,
      metadata: {
        requestPublicId: request.publicId,
        category: request.category,
        visibility: request.visibility,
        isAnonymous: request.isAnonymous,
      },
    });

    return this.safeRow(request, authorId, true);
  }

  async listFeed(viewerId: string) {
    const requests = await this.prisma.duaRequest.findMany({
      where: {
        visibility: 'MEMBERS',
        status: { in: ['OPEN', 'ANSWERED'] },
        author: {
          blocksReceived: { none: { blockerId: viewerId } },
          blocksInitiated: { none: { blockedId: viewerId } },
        },
      },
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
      take: 50,
      select: this.rowSelect(viewerId),
    });
    return requests.map((request) => this.safeRow(request, viewerId, false));
  }

  async listMine(authorId: string) {
    const requests = await this.prisma.duaRequest.findMany({
      where: { authorId },
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: this.rowSelect(authorId),
    });
    return requests.map((request) => this.safeRow(request, authorId, true));
  }

  async pray(userId: string, requestPublicId: string) {
    await this.assertPrayerAllowed(userId);
    const request = await this.prisma.duaRequest.findFirst({
      where: {
        publicId: requestPublicId,
        visibility: 'MEMBERS',
        status: { in: ['OPEN', 'ANSWERED'] },
        author: {
          blocksReceived: { none: { blockerId: userId } },
          blocksInitiated: { none: { blockedId: userId } },
        },
      },
      select: { id: true, publicId: true, authorId: true },
    });
    if (!request) throw new NotFoundException('Prayer request not found');
    if (request.authorId === userId) {
      throw new BadRequestException('You cannot pray on your own request');
    }

    const existing = await this.prisma.duaPrayer.findUnique({
      where: {
        requestId_userId: {
          requestId: request.id,
          userId,
        },
      },
      select: { requestId: true },
    });

    if (!existing) {
      await this.prisma.duaPrayer.create({
        data: { requestId: request.id, userId },
      });
      await this.audit.write({
        actorId: userId,
        module: 'DUA_BOX',
        action: 'DUA_PRAYER_RECORDED',
        entityType: 'DuaRequest',
        entityId: request.id,
        metadata: { requestPublicId: request.publicId },
      });
    }

    const prayerCount = await this.prisma.duaPrayer.count({
      where: { requestId: request.id },
    });
    return { prayed: true, duplicate: Boolean(existing), prayerCount };
  }

  async updateStatus(
    authorId: string,
    requestPublicId: string,
    status: MemberDuaRequestStatus,
  ) {
    const request = await this.prisma.duaRequest.findFirst({
      where: {
        publicId: requestPublicId,
        authorId,
        status: { not: 'REMOVED' },
      },
      select: { id: true, publicId: true, status: true },
    });
    if (!request) throw new NotFoundException('Prayer request not found');

    const now = new Date();
    const updated = await this.prisma.duaRequest.update({
      where: { id: request.id },
      data: {
        status,
        answeredAt: status === 'ANSWERED' ? now : null,
        closedAt: status === 'CLOSED' ? now : null,
      },
      select: this.rowSelect(authorId),
    });
    await this.audit.write({
      actorId: authorId,
      module: 'DUA_BOX',
      action: 'DUA_REQUEST_STATUS_UPDATED',
      entityType: 'DuaRequest',
      entityId: request.id,
      oldValues: { status: request.status },
      newValues: { status },
      metadata: { requestPublicId: request.publicId },
    });
    return this.safeRow(updated, authorId, true);
  }

  private rowSelect(viewerId: string) {
    return {
      id: true,
      publicId: true,
      authorId: true,
      category: true,
      visibility: true,
      body: true,
      isAnonymous: true,
      status: true,
      answeredAt: true,
      closedAt: true,
      createdAt: true,
      updatedAt: true,
      author: {
        select: {
          profile: { select: { displayName: true } },
        },
      },
      prayers: {
        where: { userId: viewerId },
        select: { userId: true },
        take: 1,
      },
      _count: { select: { prayers: true } },
    } as const;
  }

  private safeRow(
    request: DuaRow,
    viewerId: string,
    ownerView: boolean,
  ) {
    return {
      publicId: request.publicId,
      ownedByViewer: request.authorId === viewerId,
      category: request.category,
      visibility: request.visibility,
      body: request.body,
      isAnonymous: request.isAnonymous,
      status: request.status,
      author:
        request.isAnonymous && !ownerView
          ? { displayName: 'فاعل خير', anonymous: true }
          : {
              displayName:
                request.author.profile?.displayName ?? 'عضو السعد',
              anonymous: request.isAnonymous,
            },
      prayed: request.prayers.length > 0,
      prayerCount: request._count.prayers,
      answeredAt: request.answeredAt,
      closedAt: request.closedAt,
      createdAt: request.createdAt,
      updatedAt: request.updatedAt,
    };
  }

  private async assertCreateAllowed(userId: string) {
    const since = new Date(Date.now() - 24 * 60 * 60_000);
    const count = await this.prisma.duaRequest.count({
      where: { authorId: userId, createdAt: { gte: since } },
    });
    if (count >= 10) {
      this.rejectRateLimit(
        'DUA_REQUEST_DAILY_LIMIT',
        'Daily prayer request limit reached',
      );
    }
  }

  private async assertPrayerAllowed(userId: string) {
    const since = new Date(Date.now() - 24 * 60 * 60_000);
    const count = await this.prisma.duaPrayer.count({
      where: { userId, createdAt: { gte: since } },
    });
    if (count >= 200) {
      this.rejectRateLimit(
        'DUA_PRAYER_DAILY_LIMIT',
        'Daily prayer interaction limit reached',
      );
    }
  }

  private rejectRateLimit(code: string, message: string): never {
    throw new HttpException(
      { statusCode: HttpStatus.TOO_MANY_REQUESTS, code, message },
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }

  private publicId(): string {
    return `dua_${randomBytes(10).toString('hex')}`.slice(0, 20);
  }
}
