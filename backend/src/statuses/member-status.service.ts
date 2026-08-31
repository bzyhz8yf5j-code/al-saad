import {
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateMemberStatusDto } from './dto/create-member-status.dto';

type StatusRow = {
  id: string;
  publicId: string;
  authorId: string;
  kind: string;
  body: string;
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
  ) {}

  async create(authorId: string, dto: CreateMemberStatusDto) {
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

    return this.safeRow(status, author, authorId);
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

    const author = await this.author(authorId);
    return rows.map((row) => this.safeRow(row, author, authorId));
  }

  async remove(authorId: string, publicId: string) {
    const status = await this.prisma.memberStatus.findFirst({
      where: { publicId, authorId },
      select: { id: true, publicId: true },
    });
    if (!status) throw new NotFoundException('Status not found');

    await this.prisma.memberStatus.delete({ where: { id: status.id } });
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

  private safeRow(row: StatusRow, author: AuthorRow, viewerId: string) {
    return {
      publicId: row.publicId,
      ownedByViewer: row.authorId === viewerId,
      kind: row.kind,
      body: row.body,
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
