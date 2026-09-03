import {
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateSaadSeedDto } from './dto/create-saad-seed.dto';
import type {
  CreateSupportRequestDto,
  SupportRequestTopic,
} from './dto/create-support-request.dto';
import type { ReviewSaadSeedDto } from './dto/review-saad-seed.dto';

const SUPPORT_PREFIX = 'SUPPORT_';
const REVIEW_STATUSES = ['SUBMITTED', 'APPROVED', 'REJECTED'] as const;

@Injectable()
export class SaadSeedService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async listMine(userId: string, rawLimit?: string) {
    const limit = this.limit(rawLimit, 50, 100);
    const rows = await this.prisma.saadSeed.findMany({
      where: {
        submittedById: userId,
        NOT: { category: { startsWith: SUPPORT_PREFIX } },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return rows.map((row) => ({
      publicId: row.publicId,
      title: row.title,
      idea: row.idea,
      category: row.category,
      status: row.status,
      moderatorNote: row.moderatorNote,
      reviewedAt: row.reviewedAt,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }));
  }

  async listApproved(rawLimit?: string) {
    const limit = this.limit(rawLimit, 24, 60);
    const rows = await this.prisma.saadSeed.findMany({
      where: {
        status: 'APPROVED',
        NOT: { category: { startsWith: SUPPORT_PREFIX } },
      },
      orderBy: [{ reviewedAt: 'desc' }, { createdAt: 'desc' }],
      take: limit,
    });
    return rows.map((row) => ({
      publicId: row.publicId,
      title: row.title,
      idea: row.idea,
      category: row.category,
      contributorLabel: 'فكرة من عضو في السعد',
      approvedAt: row.reviewedAt ?? row.updatedAt,
    }));
  }

  async create(userId: string, dto: CreateSaadSeedDto) {
    await this.assertDailyIdeaLimit(userId);
    const title = this.clean(dto.title);
    const idea = this.clean(dto.idea);
    const category = dto.category ?? 'GENERAL';

    const since = new Date(Date.now() - 7 * 24 * 60 * 60_000);
    const duplicate = await this.prisma.saadSeed.findFirst({
      where: {
        submittedById: userId,
        title,
        idea,
        createdAt: { gte: since },
      },
      select: { publicId: true },
    });
    if (duplicate) {
      throw new ConflictException({
        code: 'SAAD_SEED_DUPLICATE',
        message: 'هذه الفكرة مرسلة مسبقاً',
      });
    }

    const row = await this.prisma.saadSeed.create({
      data: {
        publicId: this.publicId(),
        submittedById: userId,
        title,
        idea,
        category,
      },
    });

    await this.audit.write({
      actorId: userId,
      module: 'SAAD_SEED',
      action: 'SAAD_SEED_SUBMITTED',
      entityType: 'SaadSeed',
      entityId: row.id,
      metadata: { seedPublicId: row.publicId, category },
    });

    return {
      publicId: row.publicId,
      title: row.title,
      idea: row.idea,
      category: row.category,
      status: row.status,
      moderatorNote: null,
      reviewedAt: null,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  async listSupportMine(userId: string, rawLimit?: string) {
    const limit = this.limit(rawLimit, 20, 50);
    const rows = await this.prisma.saadSeed.findMany({
      where: {
        submittedById: userId,
        category: { startsWith: SUPPORT_PREFIX },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    return rows.map((row) => this.supportRecord(row));
  }

  async createSupportRequest(userId: string, dto: CreateSupportRequestDto) {
    await this.assertSupportDailyLimit(userId);

    const subject = this.clean(dto.subject);
    const details = this.clean(dto.details);
    const category = this.supportCategory(dto.topic);
    const since = new Date(Date.now() - 24 * 60 * 60_000);

    const duplicate = await this.prisma.saadSeed.findFirst({
      where: {
        submittedById: userId,
        category,
        title: subject,
        idea: details,
        createdAt: { gte: since },
      },
      select: { publicId: true },
    });

    if (duplicate) {
      throw new ConflictException({
        code: 'SUPPORT_REQUEST_DUPLICATE',
        message: 'هذا الطلب وصلنا بالفعل، وتقدر تتابع حالته من سجل طلباتك',
      });
    }

    const row = await this.prisma.saadSeed.create({
      data: {
        publicId: this.publicId(),
        submittedById: userId,
        title: subject,
        idea: details,
        category,
      },
    });

    await this.audit.write({
      actorId: userId,
      module: 'SUPPORT',
      action: 'SUPPORT_REQUEST_SUBMITTED',
      entityType: 'SaadSeed',
      entityId: row.id,
      metadata: {
        requestPublicId: row.publicId,
        topic: dto.topic,
      },
    });

    return this.supportRecord(row);
  }

  async listForReview(rawStatus?: string, rawLimit?: string) {
    const status = this.reviewStatus(rawStatus);
    const limit = this.limit(rawLimit, 50, 100);
    const rows = await this.prisma.saadSeed.findMany({
      where: {
        status,
        NOT: { category: { startsWith: SUPPORT_PREFIX } },
      },
      orderBy: { createdAt: 'asc' },
      take: limit,
      select: {
        id: true,
        publicId: true,
        title: true,
        idea: true,
        category: true,
        status: true,
        moderatorNote: true,
        createdAt: true,
        reviewedAt: true,
        submittedBy: {
          select: {
            publicId: true,
            profile: { select: { displayName: true, fullName: true } },
          },
        },
      },
    });
    return rows.map(({ id: _id, submittedBy, ...row }) => ({
      ...row,
      submitter: {
        publicId: submittedBy.publicId,
        displayName:
          submittedBy.profile?.displayName ??
          submittedBy.profile?.fullName ??
          'عضو السعد',
      },
    }));
  }

  async listSupportForReview(rawStatus?: string, rawLimit?: string) {
    const status = this.reviewStatus(rawStatus);
    const limit = this.limit(rawLimit, 40, 100);
    const rows = await this.prisma.saadSeed.findMany({
      where: {
        status,
        category: { startsWith: SUPPORT_PREFIX },
      },
      orderBy: { createdAt: 'asc' },
      take: limit,
      select: {
        publicId: true,
        title: true,
        idea: true,
        category: true,
        status: true,
        moderatorNote: true,
        createdAt: true,
        updatedAt: true,
        reviewedAt: true,
        submittedBy: {
          select: {
            profile: { select: { displayName: true, fullName: true } },
          },
        },
      },
    });

    return rows.map(({ submittedBy, ...row }) => ({
      ...this.supportRecord(row),
      reviewedAt: row.reviewedAt,
      memberName:
        submittedBy.profile?.displayName ??
        submittedBy.profile?.fullName ??
        'عضو السعد',
    }));
  }

  async review(
    reviewerId: string,
    publicId: string,
    dto: ReviewSaadSeedDto,
  ) {
    const existing = await this.prisma.saadSeed.findUnique({
      where: { publicId },
      select: { id: true, status: true, category: true },
    });
    if (!existing || existing.category.startsWith(SUPPORT_PREFIX)) {
      throw new NotFoundException('Saad seed not found');
    }

    const moderatorNote = dto.moderatorNote?.trim() || null;
    const row = await this.prisma.saadSeed.update({
      where: { publicId },
      data: {
        status: dto.status,
        moderatorNote,
        reviewedById: reviewerId,
        reviewedAt: new Date(),
      },
    });

    await this.audit.write({
      actorId: reviewerId,
      module: 'SAAD_SEED',
      action: 'SAAD_SEED_REVIEWED',
      entityType: 'SaadSeed',
      entityId: row.id,
      metadata: {
        seedPublicId: row.publicId,
        previousStatus: existing.status,
        status: row.status,
      },
    });

    return {
      publicId: row.publicId,
      status: row.status,
      moderatorNote: row.moderatorNote,
      reviewedAt: row.reviewedAt,
    };
  }

  async reviewSupportRequest(
    reviewerId: string,
    publicId: string,
    dto: ReviewSaadSeedDto,
  ) {
    const existing = await this.prisma.saadSeed.findUnique({
      where: { publicId },
      select: { id: true, status: true, category: true },
    });
    if (!existing || !existing.category.startsWith(SUPPORT_PREFIX)) {
      throw new NotFoundException('Support request not found');
    }

    const response = dto.moderatorNote?.trim() || null;
    const row = await this.prisma.saadSeed.update({
      where: { publicId },
      data: {
        status: dto.status,
        moderatorNote: response,
        reviewedById: reviewerId,
        reviewedAt: new Date(),
      },
    });

    await this.audit.write({
      actorId: reviewerId,
      module: 'SUPPORT',
      action: 'SUPPORT_REQUEST_REVIEWED',
      entityType: 'SaadSeed',
      entityId: row.id,
      metadata: {
        requestPublicId: row.publicId,
        topic: this.supportTopic(row.category),
        previousStatus: existing.status,
        status: row.status,
      },
    });

    return this.supportRecord(row);
  }

  private async assertDailyIdeaLimit(userId: string) {
    const since = new Date(Date.now() - 24 * 60 * 60_000);
    const count = await this.prisma.saadSeed.count({
      where: {
        submittedById: userId,
        createdAt: { gte: since },
        NOT: { category: { startsWith: SUPPORT_PREFIX } },
      },
    });
    if (count >= 3) {
      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          code: 'SAAD_SEED_DAILY_LIMIT',
          message: 'وصلت إلى الحد اليومي لإرسال الأفكار',
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  private async assertSupportDailyLimit(userId: string) {
    const since = new Date(Date.now() - 24 * 60 * 60_000);
    const count = await this.prisma.saadSeed.count({
      where: {
        submittedById: userId,
        category: { startsWith: SUPPORT_PREFIX },
        createdAt: { gte: since },
      },
    });
    if (count >= 5) {
      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          code: 'SUPPORT_REQUEST_DAILY_LIMIT',
          message: 'عندك عدة طلبات مفتوحة اليوم. تابعها من سجل الدعم قبل إرسال طلب جديد.',
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  private supportRecord(row: {
    publicId: string;
    title: string;
    idea: string;
    category: string;
    status: string;
    moderatorNote: string | null;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      publicId: row.publicId,
      topic: this.supportTopic(row.category),
      subject: row.title,
      details: row.idea,
      status: row.status,
      response: row.moderatorNote,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  private supportCategory(topic: SupportRequestTopic) {
    return `${SUPPORT_PREFIX}${topic}`;
  }

  private supportTopic(category: string): SupportRequestTopic {
    const value = category.startsWith(SUPPORT_PREFIX)
      ? category.slice(SUPPORT_PREFIX.length)
      : 'OTHER';
    if (
      value === 'ACCOUNT' ||
      value === 'MESSAGING' ||
      value === 'PRIVACY' ||
      value === 'LOCATION' ||
      value === 'PERFORMANCE' ||
      value === 'CONTENT'
    ) {
      return value;
    }
    return 'OTHER';
  }

  private reviewStatus(rawStatus?: string) {
    const status = rawStatus?.trim().toUpperCase() || 'SUBMITTED';
    if (!REVIEW_STATUSES.includes(status as (typeof REVIEW_STATUSES)[number])) {
      throw new HttpException('status is invalid', HttpStatus.BAD_REQUEST);
    }
    return status;
  }

  private clean(value: string) {
    return value.trim().replace(/\s+/g, ' ');
  }

  private limit(raw: string | undefined, fallback: number, max: number) {
    if (!raw?.trim()) return fallback;
    const value = Number(raw);
    if (!Number.isFinite(value) || value < 1 || value > max) {
      throw new HttpException('limit is invalid', HttpStatus.BAD_REQUEST);
    }
    return Math.floor(value);
  }

  private publicId() {
    return `seed_${randomBytes(8).toString('hex')}`;
  }
}
