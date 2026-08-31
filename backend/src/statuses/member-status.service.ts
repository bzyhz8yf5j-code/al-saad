import {
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { AuditService } from '../audit/audit.service';
import { MediaService } from '../media/media.service';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateMemberStatusDto } from './dto/create-member-status.dto';
import type { CreateMemberStatusMediaDto } from './dto/create-member-status-media.dto';

type StatusRow = {
  id: string;
  publicId: string;
  authorId: string;
  kind: string;
  body: string;
  mediaFileId: string | null;
  mediaKind: string | null;
  createdAt: Date;
  expiresAt: Date;
};

type AuthorRow = {
  id: string;
  publicId: string;
  profile: {
    displayName: string | null;
    fullName: string;
    avatarFileId: string | null;
  } | null;
};

@Injectable()
export class MemberStatusService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly media: MediaService,
  ) {}

  async create(authorId: string, dto: CreateMemberStatusDto) {
    await this.cleanupExpiredStatuses().catch(() => undefined);
    await this.assertCreateAllowed(authorId);
    const now = new Date();
    const status = await this.prisma.memberStatus.create({
      data: {
        publicId: this.publicId(),
        authorId,
        kind: dto.kind,
        body: dto.body.trim(),
        expiresAt: new Date(now.getTime() + 24 * 60 * 60_000),
      },
    });

    const author = await this.author(authorId);
    await this.audit.write({
      actorId: authorId,
      module: 'MEMBER_STATUS',
      action: 'STATUS_CREATED',
      entityType: 'MemberStatus',
      entityId: status.id,
      metadata: { publicId: status.publicId, kind: status.kind },
    });

    return this.safeRow(status, author, authorId, 0);
  }

  async createWithMedia(
    authorId: string,
    dto: CreateMemberStatusMediaDto,
    file: Express.Multer.File,
  ) {
    await this.cleanupExpiredStatuses().catch(() => undefined);
    await this.assertCreateAllowed(authorId);
    const { record, mediaKind } = await this.media.uploadMemberStatusMedia(
      authorId,
      file,
    );

    try {
      const now = new Date();
      const status = await this.prisma.memberStatus.create({
        data: {
          publicId: this.publicId(),
          authorId,
          kind: dto.kind,
          body: dto.body?.trim() ?? '',
          mediaFileId: record.id,
          mediaKind,
          expiresAt: new Date(now.getTime() + 24 * 60 * 60_000),
        },
      });

      const author = await this.author(authorId);
      await this.audit.write({
        actorId: authorId,
        module: 'MEMBER_STATUS',
        action: 'STATUS_MEDIA_CREATED',
        entityType: 'MemberStatus',
        entityId: status.id,
        metadata: {
          publicId: status.publicId,
          kind: status.kind,
          mediaKind,
          mediaFilePublicId: record.publicId,
        },
      });

      return this.safeRow(status, author, authorId, 0);
    } catch (error) {
      await this.media.rollbackUpload(record.id, record.objectKey);
      throw error;
    }
  }

  async feed(viewerId: string) {
    const blockedIds = await this.blockedUserIds(viewerId);
    const rows = await this.prisma.memberStatus.findMany({
      where: {
        expiresAt: { gt: new Date() },
        authorId: { notIn: [viewerId, ...blockedIds] },
      },
      orderBy: { createdAt: 'desc' },
      take: 120,
    });

    return this.hydrate(rows, viewerId);
  }

  async mine(authorId: string) {
    const rows = await this.prisma.memberStatus.findMany({
      where: {
        authorId,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'asc' },
      take: 30,
    });
    if (rows.length === 0) return [];

    const counts = await this.viewCounts(rows.map((row) => row.id));
    const author = await this.author(authorId);
    return rows.map((row) =>
      this.safeRow(row, author, authorId, counts.get(row.id) ?? 0),
    );
  }

  async markViewed(viewerId: string, publicId: string) {
    const status = await this.accessibleStatus(viewerId, publicId);
    if (status.authorId === viewerId) {
      return { viewed: false, ownedByViewer: true };
    }

    await this.prisma.memberStatusView.upsert({
      where: {
        statusId_viewerId: {
          statusId: status.id,
          viewerId,
        },
      },
      update: {},
      create: {
        statusId: status.id,
        viewerId,
      },
    });

    return { viewed: true, ownedByViewer: false };
  }

  async viewers(authorId: string, publicId: string) {
    const status = await this.prisma.memberStatus.findFirst({
      where: { publicId, authorId, expiresAt: { gt: new Date() } },
      select: { id: true },
    });
    if (!status) throw new NotFoundException('Status not found');

    const [count, views] = await Promise.all([
      this.prisma.memberStatusView.count({ where: { statusId: status.id } }),
      this.prisma.memberStatusView.findMany({
        where: { statusId: status.id },
        orderBy: { viewedAt: 'desc' },
        take: 100,
      }),
    ]);

    const viewerIds = [...new Set(views.map((view) => view.viewerId))];
    const users = await this.prisma.user.findMany({
      where: { id: { in: viewerIds }, status: 'ACTIVE', deletedAt: null },
      select: {
        id: true,
        publicId: true,
        profile: {
          select: {
            displayName: true,
            fullName: true,
            avatarFileId: true,
          },
        },
      },
    });
    const byId = new Map(users.map((user) => [user.id, user]));

    return {
      count,
      viewers: views.flatMap((view) => {
        const user = byId.get(view.viewerId);
        if (!user) return [];
        return [
          {
            publicId: user.publicId,
            displayName:
              user.profile?.displayName ?? user.profile?.fullName ?? 'عضو السعد',
            avatarUrl: user.profile?.avatarFileId
              ? `/api/v1/members/${user.publicId}/avatar`
              : null,
            viewedAt: view.viewedAt,
          },
        ];
      }),
    };
  }

  async readMedia(viewerId: string, publicId: string) {
    const status = await this.accessibleStatus(viewerId, publicId);
    if (!status.mediaFileId) throw new NotFoundException('Status media not found');

    const result = await this.media.readStoredFile(status.mediaFileId);
    if (
      result.file.ownerId !== status.authorId ||
      !this.isStatusMedia(result.file.metadata)
    ) {
      throw new NotFoundException('Status media not found');
    }
    return result;
  }

  async remove(authorId: string, publicId: string) {
    const status = await this.prisma.memberStatus.findFirst({
      where: { publicId, authorId },
      select: { id: true, publicId: true, mediaFileId: true },
    });
    if (!status) throw new NotFoundException('Status not found');

    const storedFile = status.mediaFileId
      ? await this.prisma.storedFile.findUnique({
          where: { id: status.mediaFileId },
          select: { publicId: true },
        })
      : null;

    await this.prisma.memberStatus.delete({ where: { id: status.id } });
    if (storedFile) {
      await this.media.remove(storedFile.publicId, authorId).catch(() => undefined);
    }

    await this.audit.write({
      actorId: authorId,
      module: 'MEMBER_STATUS',
      action: 'STATUS_DELETED',
      entityType: 'MemberStatus',
      entityId: status.id,
      metadata: { publicId: status.publicId },
    });
    return { deleted: true, publicId: status.publicId };
  }

  private async hydrate(rows: StatusRow[], viewerId: string) {
    if (rows.length === 0) return [];
    const authorIds = [...new Set(rows.map((row) => row.authorId))];
    const authors = await this.prisma.user.findMany({
      where: {
        id: { in: authorIds },
        status: 'ACTIVE',
        deletedAt: null,
        profileVisibility: { in: ['PUBLIC', 'MEMBERS'] },
      },
      select: {
        id: true,
        publicId: true,
        profile: {
          select: {
            displayName: true,
            fullName: true,
            avatarFileId: true,
          },
        },
      },
    });
    const byId = new Map(authors.map((author) => [author.id, author]));
    return rows.flatMap((row) => {
      const author = byId.get(row.authorId);
      return author ? [this.safeRow(row, author, viewerId)] : [];
    });
  }

  private async accessibleStatus(viewerId: string, publicId: string) {
    const status = await this.prisma.memberStatus.findFirst({
      where: { publicId, expiresAt: { gt: new Date() } },
      select: {
        id: true,
        publicId: true,
        authorId: true,
        mediaFileId: true,
      },
    });
    if (!status) throw new NotFoundException('Status not found');
    if (status.authorId === viewerId) return status;

    const blocked = await this.prisma.userBlock.findFirst({
      where: {
        OR: [
          { blockerId: viewerId, blockedId: status.authorId },
          { blockerId: status.authorId, blockedId: viewerId },
        ],
      },
      select: { id: true },
    });
    if (blocked) throw new NotFoundException('Status not found');

    const author = await this.prisma.user.findFirst({
      where: {
        id: status.authorId,
        status: 'ACTIVE',
        deletedAt: null,
        profileVisibility: { in: ['PUBLIC', 'MEMBERS'] },
      },
      select: { id: true },
    });
    if (!author) throw new NotFoundException('Status not found');
    return status;
  }

  private async viewCounts(statusIds: string[]) {
    if (statusIds.length === 0) return new Map<string, number>();
    const rows = await this.prisma.memberStatusView.groupBy({
      by: ['statusId'],
      where: { statusId: { in: statusIds } },
      _count: { _all: true },
    });
    return new Map(rows.map((row) => [row.statusId, row._count._all]));
  }

  private async cleanupExpiredStatuses(limit = 50): Promise<void> {
    const now = new Date();
    const expired = await this.prisma.memberStatus.findMany({
      where: { expiresAt: { lte: now } },
      orderBy: { expiresAt: 'asc' },
      take: Math.min(Math.max(limit, 1), 100),
      select: {
        id: true,
        authorId: true,
        mediaFileId: true,
      },
    });
    if (expired.length === 0) return;

    const mediaOwnerById = new Map(
      expired.flatMap((status) =>
        status.mediaFileId ? [[status.mediaFileId, status.authorId] as const] : [],
      ),
    );
    const mediaIds = [...mediaOwnerById.keys()];
    const files = mediaIds.length
      ? await this.prisma.storedFile.findMany({
          where: { id: { in: mediaIds }, deletedAt: null },
          select: { id: true, publicId: true, ownerId: true },
        })
      : [];

    await this.prisma.memberStatus.deleteMany({
      where: {
        id: { in: expired.map((status) => status.id) },
        expiresAt: { lte: now },
      },
    });

    await Promise.all(
      files.map(async (file) => {
        const ownerId = file.ownerId ?? mediaOwnerById.get(file.id);
        if (!ownerId) return;
        await this.media.remove(file.publicId, ownerId).catch(() => undefined);
      }),
    );
  }

  private async author(userId: string): Promise<AuthorRow> {
    const author = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        publicId: true,
        profile: {
          select: {
            displayName: true,
            fullName: true,
            avatarFileId: true,
          },
        },
      },
    });
    if (!author) throw new NotFoundException('Member not found');
    return author;
  }

  private safeRow(
    row: StatusRow,
    author: AuthorRow,
    viewerId: string,
    viewCount?: number,
  ) {
    const ownedByViewer = row.authorId === viewerId;
    return {
      publicId: row.publicId,
      ownedByViewer,
      kind: row.kind,
      body: row.body,
      mediaKind: row.mediaKind,
      mediaUrl: row.mediaFileId
        ? `/api/v1/statuses/${row.publicId}/media`
        : null,
      ...(ownedByViewer ? { viewCount: viewCount ?? 0 } : {}),
      author: {
        publicId: author.publicId,
        displayName:
          author.profile?.displayName ?? author.profile?.fullName ?? 'عضو السعد',
        avatarUrl: author.profile?.avatarFileId
          ? `/api/v1/members/${author.publicId}/avatar`
          : null,
      },
      createdAt: row.createdAt,
      expiresAt: row.expiresAt,
    };
  }

  private isStatusMedia(metadata: unknown): boolean {
    if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) {
      return false;
    }
    return (metadata as Record<string, unknown>).purpose === 'MEMBER_STATUS_MEDIA';
  }

  private async blockedUserIds(userId: string) {
    const pairs = await this.prisma.userBlock.findMany({
      where: {
        OR: [{ blockerId: userId }, { blockedId: userId }],
      },
      select: { blockerId: true, blockedId: true },
    });
    return [
      ...new Set(
        pairs.map((pair) =>
          pair.blockerId === userId ? pair.blockedId : pair.blockerId,
        ),
      ),
    ];
  }

  private async assertCreateAllowed(authorId: string) {
    const since = new Date(Date.now() - 24 * 60 * 60_000);
    const count = await this.prisma.memberStatus.count({
      where: { authorId, createdAt: { gte: since } },
    });
    if (count >= 20) {
      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          code: 'MEMBER_STATUS_DAILY_LIMIT',
          message: 'Daily status limit reached',
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  private publicId() {
    return `sts_${randomBytes(10).toString('hex')}`.slice(0, 20);
  }
}
