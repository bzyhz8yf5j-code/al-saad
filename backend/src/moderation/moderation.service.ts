import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import type { Prisma } from '../../generated/prisma/client';
import type {
  AbuseReportReason,
  ModerationResolutionAction,
} from '../../generated/prisma/enums';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAbuseReportDto } from './dto/create-abuse-report.dto';
import { ListModerationReportsQueryDto } from './dto/list-moderation-reports-query.dto';
import { ReviewAbuseReportDto } from './dto/review-abuse-report.dto';
import { InteractionRateLimitService } from './interaction-rate-limit.service';

@Injectable()
export class ModerationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly rateLimits: InteractionRateLimitService,
  ) {}

  async reportUser(
    reporterId: string,
    targetPublicId: string,
    dto: CreateAbuseReportDto,
  ) {
    await this.rateLimits.assertReportAllowed(reporterId);
    const target = await this.prisma.user.findUnique({
      where: { publicId: targetPublicId },
      select: {
        id: true,
        publicId: true,
        status: true,
        deletedAt: true,
        profile: { select: { displayName: true } },
      },
    });
    if (!target || target.deletedAt || target.status === 'DEACTIVATED') {
      throw new NotFoundException('Member not found');
    }
    if (target.id === reporterId) {
      throw new BadRequestException('A user cannot report their own account');
    }

    return this.createReport({
      reporterId,
      subjectUserId: target.id,
      targetType: 'USER',
      reason: dto.reason,
      details: dto.details,
      reportedUserId: target.id,
      evidence: {
        publicId: target.publicId,
        displayName: target.profile?.displayName ?? null,
        statusAtReport: target.status,
      },
    });
  }

  async reportMessage(
    reporterId: string,
    messagePublicId: string,
    dto: CreateAbuseReportDto,
  ) {
    await this.rateLimits.assertReportAllowed(reporterId);
    const message = await this.prisma.directMessage.findUnique({
      where: { publicId: messagePublicId },
      select: {
        id: true,
        publicId: true,
        senderId: true,
        body: true,
        createdAt: true,
        deletedAt: true,
        sender: { select: { publicId: true } },
        conversation: {
          select: { participantOneId: true, participantTwoId: true },
        },
      },
    });
    if (
      !message ||
      ![message.conversation.participantOneId, message.conversation.participantTwoId].includes(
        reporterId,
      ) ||
      message.senderId === reporterId
    ) {
      throw new NotFoundException('Message not found');
    }

    return this.createReport({
      reporterId,
      subjectUserId: message.senderId,
      targetType: 'DIRECT_MESSAGE',
      reason: dto.reason,
      details: dto.details,
      directMessageId: message.id,
      evidence: {
        publicId: message.publicId,
        senderPublicId: message.sender.publicId,
        bodySnapshot: message.body.slice(0, 1000),
        messageCreatedAt: message.createdAt.toISOString(),
        deletedAt: message.deletedAt?.toISOString() ?? null,
      },
    });
  }

  async reportGroup(
    reporterId: string,
    groupPublicId: string,
    dto: CreateAbuseReportDto,
  ) {
    await this.rateLimits.assertReportAllowed(reporterId);
    const group = await this.prisma.memberGroup.findUnique({
      where: { publicId: groupPublicId },
      select: {
        id: true,
        publicId: true,
        ownerId: true,
        name: true,
        description: true,
        status: true,
        memberships: {
          where: { userId: reporterId },
          select: { userId: true },
        },
      },
    });
    if (!group || group.memberships.length === 0) {
      throw new NotFoundException('Group not found');
    }
    if (group.ownerId === reporterId) {
      throw new BadRequestException('A group owner cannot report their own group');
    }

    return this.createReport({
      reporterId,
      subjectUserId: group.ownerId,
      targetType: 'MEMBER_GROUP',
      reason: dto.reason,
      details: dto.details,
      memberGroupId: group.id,
      evidence: {
        publicId: group.publicId,
        name: group.name,
        descriptionSnapshot: group.description?.slice(0, 1000) ?? null,
        statusAtReport: group.status,
      },
    });
  }

  async reportDuaRequest(
    reporterId: string,
    requestPublicId: string,
    dto: CreateAbuseReportDto,
  ) {
    await this.rateLimits.assertReportAllowed(reporterId);
    const request = await this.prisma.duaRequest.findFirst({
      where: {
        publicId: requestPublicId,
        visibility: 'MEMBERS',
        status: { not: 'REMOVED' },
      },
      select: {
        id: true,
        publicId: true,
        authorId: true,
        body: true,
        category: true,
        status: true,
        createdAt: true,
      },
    });
    if (!request) throw new NotFoundException('Prayer request not found');
    if (request.authorId === reporterId) {
      throw new BadRequestException('A member cannot report their own prayer request');
    }

    return this.createReport({
      reporterId,
      subjectUserId: request.authorId,
      targetType: 'DUA_REQUEST',
      reason: dto.reason,
      details: dto.details,
      duaRequestId: request.id,
      evidence: {
        publicId: request.publicId,
        category: request.category,
        statusAtReport: request.status,
        bodySnapshot: request.body.slice(0, 1000),
        requestCreatedAt: request.createdAt.toISOString(),
      },
    });
  }

  async listOwn(reporterId: string) {
    const reports = await this.prisma.abuseReport.findMany({
      where: { reporterId },
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: {
        publicId: true,
        targetType: true,
        reason: true,
        details: true,
        status: true,
        priority: true,
        resolutionAction: true,
        moderatorNote: true,
        resolvedAt: true,
        createdAt: true,
        reportedUser: { select: { publicId: true } },
        directMessage: { select: { publicId: true } },
        memberGroup: { select: { publicId: true, name: true } },
        duaRequest: { select: { publicId: true, category: true } },
      },
    });

    return reports.map((report) => ({
      publicId: report.publicId,
      targetType: report.targetType,
      target: report.reportedUser
        ? { publicId: report.reportedUser.publicId }
        : report.directMessage
          ? { publicId: report.directMessage.publicId }
          : report.memberGroup
            ? {
                publicId: report.memberGroup.publicId,
                name: report.memberGroup.name,
              }
            : report.duaRequest
              ? {
                  publicId: report.duaRequest.publicId,
                  category: report.duaRequest.category,
                }
              : null,
      reason: report.reason,
      details: report.details,
      status: report.status,
      priority: report.priority,
      resolutionAction: report.resolutionAction,
      moderatorNote: report.moderatorNote,
      resolvedAt: report.resolvedAt,
      createdAt: report.createdAt,
    }));
  }

  async queue(query: ListModerationReportsQueryDto) {
    const where: Prisma.AbuseReportWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.targetType ? { targetType: query.targetType } : {}),
      ...(query.priority ? { priority: query.priority } : {}),
    };
    const skip = (query.page - 1) * query.limit;
    const [items, total] = await this.prisma.$transaction([
      this.prisma.abuseReport.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: [{ priority: 'desc' }, { createdAt: 'asc' }],
        select: {
          publicId: true,
          targetType: true,
          reason: true,
          status: true,
          priority: true,
          createdAt: true,
          reporter: {
            select: {
              publicId: true,
              profile: { select: { displayName: true } },
            },
          },
          reportedUser: { select: { publicId: true } },
          directMessage: { select: { publicId: true } },
          memberGroup: { select: { publicId: true, name: true } },
          duaRequest: { select: { publicId: true, category: true } },
          reviewer: { select: { publicId: true } },
        },
      }),
      this.prisma.abuseReport.count({ where }),
    ]);

    return {
      items,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        pages: Math.ceil(total / query.limit),
      },
    };
  }

  async detail(publicId: string) {
    const report = await this.prisma.abuseReport.findUnique({
      where: { publicId },
      include: {
        reporter: {
          select: {
            publicId: true,
            email: true,
            profile: { select: { displayName: true, fullName: true } },
          },
        },
        reportedUser: {
          select: {
            publicId: true,
            status: true,
            profile: { select: { displayName: true, fullName: true } },
          },
        },
        directMessage: {
          select: {
            publicId: true,
            sender: { select: { publicId: true } },
            createdAt: true,
            deletedAt: true,
          },
        },
        memberGroup: {
          select: { publicId: true, name: true, status: true },
        },
        duaRequest: {
          select: { publicId: true, category: true, status: true },
        },
        reviewer: {
          select: {
            publicId: true,
            profile: { select: { displayName: true, fullName: true } },
          },
        },
      },
    });
    if (!report) throw new NotFoundException('Report not found');
    return report;
  }

  async review(
    publicId: string,
    reviewerId: string,
    dto: ReviewAbuseReportDto,
  ) {
    if (!['IN_REVIEW', 'RESOLVED', 'DISMISSED'].includes(dto.status)) {
      throw new BadRequestException('Unsupported moderation status transition');
    }

    const report = await this.prisma.abuseReport.findUnique({
      where: { publicId },
      select: {
        id: true,
        publicId: true,
        status: true,
        targetType: true,
        reportedUserId: true,
        directMessageId: true,
        memberGroupId: true,
        duaRequestId: true,
        directMessage: { select: { senderId: true } },
        memberGroup: { select: { ownerId: true } },
        duaRequest: { select: { authorId: true } },
      },
    });
    if (!report) throw new NotFoundException('Report not found');
    if (['RESOLVED', 'DISMISSED'].includes(report.status)) {
      throw new BadRequestException('Finalized reports cannot be changed');
    }

    if (dto.status === 'IN_REVIEW') {
      const updated = await this.prisma.abuseReport.update({
        where: { id: report.id },
        data: {
          status: 'IN_REVIEW',
          reviewerId,
          priority: dto.priority,
          moderatorNote: this.nullableTrim(dto.moderatorNote),
          resolutionAction: null,
          resolvedAt: null,
        },
      });
      await this.writeReviewAudit(reviewerId, report, 'REPORT_REVIEW_STARTED', {
        status: updated.status,
        priority: updated.priority,
      });
      return updated;
    }

    const action: ModerationResolutionAction =
      dto.status === 'DISMISSED' ? 'NONE' : dto.resolutionAction ?? 'NONE';
    if (dto.status === 'RESOLVED' && action === 'NONE') {
      throw new BadRequestException('Resolved reports require a moderation action');
    }

    await this.applyResolution(report, action);
    const updated = await this.prisma.abuseReport.update({
      where: { id: report.id },
      data: {
        status: dto.status,
        reviewerId,
        priority: dto.priority,
        moderatorNote: this.nullableTrim(dto.moderatorNote),
        resolutionAction: action,
        resolvedAt: new Date(),
      },
    });
    await this.writeReviewAudit(reviewerId, report, 'REPORT_FINALIZED', {
      status: updated.status,
      resolutionAction: action,
    });
    return updated;
  }

  async summary() {
    const [open, inReview, urgent, resolvedToday] = await this.prisma.$transaction([
      this.prisma.abuseReport.count({ where: { status: 'OPEN' } }),
      this.prisma.abuseReport.count({ where: { status: 'IN_REVIEW' } }),
      this.prisma.abuseReport.count({
        where: { status: { in: ['OPEN', 'IN_REVIEW'] }, priority: 'URGENT' },
      }),
      this.prisma.abuseReport.count({
        where: {
          status: { in: ['RESOLVED', 'DISMISSED'] },
          resolvedAt: { gte: new Date(Date.now() - 24 * 60 * 60_000) },
        },
      }),
    ]);
    return { open, inReview, urgent, resolvedToday };
  }

  private async createReport(input: {
    reporterId: string;
    subjectUserId: string;
    targetType: 'USER' | 'DIRECT_MESSAGE' | 'MEMBER_GROUP' | 'DUA_REQUEST';
    reason: AbuseReportReason;
    details?: string;
    reportedUserId?: string;
    directMessageId?: string;
    memberGroupId?: string;
    duaRequestId?: string;
    evidence: Record<string, unknown>;
  }) {
    const targetWhere: Prisma.AbuseReportWhereInput = input.reportedUserId
      ? { reportedUserId: input.reportedUserId }
      : input.directMessageId
        ? { directMessageId: input.directMessageId }
        : input.memberGroupId
          ? { memberGroupId: input.memberGroupId }
          : { duaRequestId: input.duaRequestId };
    const existing = await this.prisma.abuseReport.findFirst({
      where: {
        reporterId: input.reporterId,
        status: { in: ['OPEN', 'IN_REVIEW'] },
        ...targetWhere,
      },
    });
    if (existing) {
      return { ...existing, duplicate: true };
    }

    const report = await this.prisma.abuseReport.create({
      data: {
        publicId: this.publicId(),
        reporterId: input.reporterId,
        subjectUserId: input.subjectUserId,
        targetType: input.targetType,
        reason: input.reason,
        details: this.nullableTrim(input.details),
        priority: this.priority(input.reason),
        reportedUserId: input.reportedUserId,
        directMessageId: input.directMessageId,
        memberGroupId: input.memberGroupId,
        duaRequestId: input.duaRequestId,
        evidence: input.evidence as Prisma.InputJsonValue,
      },
    });

    await this.audit.write({
      actorId: input.reporterId,
      module: 'MODERATION',
      action: 'ABUSE_REPORT_SUBMITTED',
      entityType: 'AbuseReport',
      entityId: report.id,
      metadata: {
        reportPublicId: report.publicId,
        targetType: report.targetType,
        reason: report.reason,
      },
    });

    return { ...report, duplicate: false };
  }

  private async applyResolution(
    report: {
      reportedUserId: string | null;
      directMessageId: string | null;
      memberGroupId: string | null;
      duaRequestId: string | null;
      directMessage: { senderId: string } | null;
      memberGroup: { ownerId: string } | null;
      duaRequest: { authorId: string } | null;
    },
    action: ModerationResolutionAction,
  ) {
    if (action === 'NONE' || action === 'WARNING') return;

    if (action === 'CONTENT_REMOVED') {
      if (report.duaRequestId) {
        await this.prisma.duaRequest.update({
          where: { id: report.duaRequestId },
          data: { status: 'REMOVED' },
        });
        return;
      }
      if (!report.directMessageId) {
        throw new BadRequestException(
          'Content removal requires a message or prayer request report',
        );
      }
      await this.prisma.directMessage.update({
        where: { id: report.directMessageId },
        data: {
          body: 'تم حذف الرسالة بواسطة الإشراف',
          deletedAt: new Date(),
        },
      });
      return;
    }

    if (action === 'GROUP_ARCHIVED') {
      if (!report.memberGroupId) {
        throw new BadRequestException('Group archiving requires a group report');
      }
      await this.prisma.memberGroup.update({
        where: { id: report.memberGroupId },
        data: { status: 'ARCHIVED' },
      });
      return;
    }

    if (action === 'USER_SUSPENDED') {
      const userId =
        report.reportedUserId ??
        report.directMessage?.senderId ??
        report.memberGroup?.ownerId ??
        report.duaRequest?.authorId;
      if (!userId) {
        throw new BadRequestException('No user is associated with this report');
      }
      await this.prisma.$transaction([
        this.prisma.user.update({
          where: { id: userId },
          data: { status: 'SUSPENDED', lockedUntil: null },
        }),
        this.prisma.userSession.updateMany({
          where: { userId, status: 'ACTIVE' },
          data: {
            status: 'REVOKED',
            revokedAt: new Date(),
            revokeReason: 'moderation_suspension',
          },
        }),
      ]);
    }
  }

  private writeReviewAudit(
    reviewerId: string,
    report: { id: string; publicId: string; targetType: string },
    action: string,
    metadata: Record<string, unknown>,
  ) {
    return this.audit.write({
      actorId: reviewerId,
      module: 'MODERATION',
      action,
      entityType: 'AbuseReport',
      entityId: report.id,
      metadata: {
        reportPublicId: report.publicId,
        targetType: report.targetType,
        ...metadata,
      },
    });
  }

  private priority(reason: AbuseReportReason) {
    return ['HARASSMENT', 'HATE_OR_ABUSE', 'SCAM_OR_FRAUD', 'PRIVACY_VIOLATION'].includes(
      reason,
    )
      ? ('HIGH' as const)
      : ('NORMAL' as const);
  }

  private nullableTrim(value?: string): string | null | undefined {
    if (value === undefined) return undefined;
    const trimmed = value.trim();
    return trimmed || null;
  }

  private publicId(): string {
    return `rpt_${randomBytes(10).toString('hex')}`.slice(0, 20);
  }
}
