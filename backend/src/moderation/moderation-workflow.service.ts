import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import type { Prisma } from '../../generated/prisma/client';
import type {
  ModerationAppealStatus,
  ModerationResolutionAction,
  ModerationRiskLevel,
} from '../../generated/prisma/enums';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { AssignModerationReportDto } from './dto/assign-moderation-report.dto';
import { CreateModerationAppealDto } from './dto/create-moderation-appeal.dto';
import { ListModerationAppealsQueryDto } from './dto/list-moderation-appeals-query.dto';
import { ListModerationRiskQueryDto } from './dto/list-moderation-risk-query.dto';
import { ReviewAbuseReportDto } from './dto/review-abuse-report.dto';
import { ReviewModerationAppealDto } from './dto/review-moderation-appeal.dto';

const REPORT_REVIEW_HOURS = 24;
const APPEAL_WINDOW_DAYS = 14;

@Injectable()
export class ModerationWorkflowService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async claimReport(publicId: string, reviewerId: string) {
    const report = await this.prisma.abuseReport.findUnique({
      where: { publicId },
      select: { id: true, publicId: true, status: true, reviewerId: true },
    });
    if (!report) throw new NotFoundException('Report not found');
    this.assertReportOpen(report.status);
    if (report.reviewerId && report.reviewerId !== reviewerId) {
      throw new ConflictException('Report is assigned to another reviewer');
    }

    const now = new Date();
    const updated = await this.prisma.abuseReport.update({
      where: { id: report.id },
      data: {
        reviewerId,
        assignedAt: now,
        assignmentDueAt: this.hoursFrom(now, REPORT_REVIEW_HOURS),
      },
      select: this.reportAssignmentSelect(),
    });
    await this.assignmentAudit(
      reviewerId,
      report.id,
      report.publicId,
      'REPORT_CLAIMED',
      { reviewerId },
    );
    return updated;
  }

  async assignReport(
    publicId: string,
    actorId: string,
    dto: AssignModerationReportDto,
  ) {
    const reviewer = await this.prisma.user.findFirst({
      where: {
        publicId: dto.reviewerPublicId,
        status: 'ACTIVE',
        deletedAt: null,
        roles: {
          some: {
            role: {
              code: { in: ['PLATFORM_ADMIN', 'MODERATION_REVIEWER'] },
              isActive: true,
            },
          },
        },
      },
      select: { id: true, publicId: true },
    });
    if (!reviewer) {
      throw new BadRequestException('Selected account is not an active reviewer');
    }

    const report = await this.prisma.abuseReport.findUnique({
      where: { publicId },
      select: { id: true, publicId: true, status: true, reviewerId: true },
    });
    if (!report) throw new NotFoundException('Report not found');
    this.assertReportOpen(report.status);

    const now = new Date();
    const updated = await this.prisma.abuseReport.update({
      where: { id: report.id },
      data: {
        reviewerId: reviewer.id,
        assignedAt: now,
        assignmentDueAt: this.hoursFrom(now, REPORT_REVIEW_HOURS),
      },
      select: this.reportAssignmentSelect(),
    });
    await this.assignmentAudit(
      actorId,
      report.id,
      report.publicId,
      'REPORT_ASSIGNED',
      {
        previousReviewerId: report.reviewerId,
        reviewerPublicId: reviewer.publicId,
      },
    );
    return updated;
  }

  async releaseAssignment(publicId: string, actorId: string) {
    const report = await this.prisma.abuseReport.findUnique({
      where: { publicId },
      select: { id: true, publicId: true, status: true, reviewerId: true },
    });
    if (!report) throw new NotFoundException('Report not found');
    this.assertReportOpen(report.status);

    const updated = await this.prisma.abuseReport.update({
      where: { id: report.id },
      data: {
        reviewerId: null,
        assignedAt: null,
        reviewStartedAt: null,
        assignmentDueAt: null,
        status: 'OPEN',
      },
      select: this.reportAssignmentSelect(),
    });
    await this.assignmentAudit(
      actorId,
      report.id,
      report.publicId,
      'REPORT_ASSIGNMENT_RELEASED',
      { previousReviewerId: report.reviewerId },
    );
    return updated;
  }

  async workload() {
    const activeReports = await this.prisma.abuseReport.findMany({
      where: { status: { in: ['OPEN', 'IN_REVIEW'] } },
      select: {
        reviewerId: true,
        status: true,
        assignmentDueAt: true,
      },
    });

    const reviewerIds = [
      ...new Set(
        activeReports
          .map((entry) => entry.reviewerId)
          .filter((value): value is string => value !== null),
      ),
    ];
    const reviewers = await this.prisma.user.findMany({
      where: { id: { in: reviewerIds } },
      select: {
        id: true,
        publicId: true,
        profile: { select: { displayName: true, fullName: true } },
      },
    });
    const now = Date.now();

    return {
      unassigned: activeReports.filter((entry) => entry.reviewerId === null)
        .length,
      reviewers: reviewers.map((reviewer) => {
        const rows = activeReports.filter(
          (entry) => entry.reviewerId === reviewer.id,
        );
        return {
          publicId: reviewer.publicId,
          displayName:
            reviewer.profile?.displayName ??
            reviewer.profile?.fullName ??
            'مراجع السعد',
          open: rows.filter((entry) => entry.status === 'OPEN').length,
          inReview: rows.filter((entry) => entry.status === 'IN_REVIEW')
            .length,
          overdue: rows.filter(
            (entry) =>
              entry.assignmentDueAt !== null &&
              entry.assignmentDueAt.getTime() < now,
          ).length,
        };
      }),
    };
  }

  async reviewReport(
    publicId: string,
    reviewerId: string,
    dto: ReviewAbuseReportDto,
  ) {
    if (!['IN_REVIEW', 'RESOLVED', 'DISMISSED'].includes(dto.status)) {
      throw new BadRequestException('Unsupported moderation status transition');
    }

    const report = await this.reportForDecision(publicId);
    this.assertReportOpen(report.status);
    if (report.reviewerId && report.reviewerId !== reviewerId) {
      throw new ForbiddenException('Report is assigned to another reviewer');
    }

    const now = new Date();
    if (dto.status === 'IN_REVIEW') {
      const updated = await this.prisma.abuseReport.update({
        where: { id: report.id },
        data: {
          status: 'IN_REVIEW',
          reviewerId,
          assignedAt: report.assignedAt ?? now,
          reviewStartedAt: report.reviewStartedAt ?? now,
          assignmentDueAt:
            report.assignmentDueAt ??
            this.hoursFrom(now, REPORT_REVIEW_HOURS),
          priority: dto.priority,
          moderatorNote: this.nullableTrim(dto.moderatorNote),
          resolutionAction: null,
          resolvedAt: null,
        },
      });
      await this.reviewAudit(
        reviewerId,
        report,
        'REPORT_REVIEW_STARTED',
        { priority: updated.priority },
      );
      return updated;
    }

    const action: ModerationResolutionAction =
      dto.status === 'DISMISSED'
        ? 'NONE'
        : dto.resolutionAction ?? 'NONE';
    if (dto.status === 'RESOLVED' && action === 'NONE') {
      throw new BadRequestException(
        'Resolved reports require a moderation action',
      );
    }

    const snapshot = await this.captureResolutionSnapshot(report, action);
    await this.applyResolution(report, action);
    const updated = await this.prisma.abuseReport.update({
      where: { id: report.id },
      data: {
        status: dto.status,
        reviewerId,
        assignedAt: report.assignedAt ?? now,
        reviewStartedAt: report.reviewStartedAt ?? now,
        assignmentDueAt: null,
        priority: dto.priority,
        moderatorNote: this.nullableTrim(dto.moderatorNote),
        resolutionAction: action,
        resolutionSnapshot: snapshot as Prisma.InputJsonValue,
        resolvedAt: now,
      },
    });

    if (dto.status === 'RESOLVED' && action !== 'NONE') {
      await this.addStrike(report.subjectUserId, action, now);
    }
    await this.reviewAudit(reviewerId, report, 'REPORT_FINALIZED', {
      status: dto.status,
      resolutionAction: action,
    });
    return updated;
  }

  async createAppeal(
    reportPublicId: string,
    appellantId: string,
    dto: CreateModerationAppealDto,
  ) {
    const report = await this.prisma.abuseReport.findUnique({
      where: { publicId: reportPublicId },
      select: {
        id: true,
        publicId: true,
        subjectUserId: true,
        status: true,
        resolutionAction: true,
        resolvedAt: true,
        overturnedAt: true,
        appeal: { select: { publicId: true, status: true } },
      },
    });
    if (!report || report.subjectUserId !== appellantId) {
      throw new NotFoundException('Moderation decision not found');
    }
    if (
      report.status !== 'RESOLVED' ||
      !report.resolutionAction ||
      report.resolutionAction === 'NONE' ||
      !report.resolvedAt ||
      report.overturnedAt
    ) {
      throw new BadRequestException(
        'This moderation decision cannot be appealed',
      );
    }
    if (report.appeal) {
      throw new ConflictException('An appeal already exists for this decision');
    }
    const deadline = new Date(
      report.resolvedAt.getTime() +
        APPEAL_WINDOW_DAYS * 24 * 60 * 60_000,
    );
    if (deadline < new Date()) {
      throw new BadRequestException('The appeal window has expired');
    }

    const appeal = await this.prisma.moderationAppeal.create({
      data: {
        publicId: this.publicId('apl'),
        reportId: report.id,
        appellantId,
        reason: dto.reason.trim(),
      },
      select: this.memberAppealSelect(),
    });
    await this.audit.write({
      actorId: appellantId,
      module: 'MODERATION',
      action: 'MODERATION_APPEAL_SUBMITTED',
      entityType: 'ModerationAppeal',
      entityId: appeal.id,
      metadata: { appealPublicId: appeal.publicId, reportPublicId },
    });
    return this.safeMemberAppeal(appeal);
  }

  async listOwnAppeals(appellantId: string) {
    const appeals = await this.prisma.moderationAppeal.findMany({
      where: { appellantId },
      orderBy: { submittedAt: 'desc' },
      take: 100,
      select: this.memberAppealSelect(),
    });
    return appeals.map((appeal) => this.safeMemberAppeal(appeal));
  }

  async withdrawAppeal(publicId: string, appellantId: string) {
    const appeal = await this.prisma.moderationAppeal.findFirst({
      where: { publicId, appellantId, status: 'OPEN' },
      select: { id: true, publicId: true },
    });
    if (!appeal) throw new NotFoundException('Open appeal not found');
    await this.prisma.moderationAppeal.update({
      where: { id: appeal.id },
      data: { status: 'WITHDRAWN', resolvedAt: new Date() },
    });
    await this.audit.write({
      actorId: appellantId,
      module: 'MODERATION',
      action: 'MODERATION_APPEAL_WITHDRAWN',
      entityType: 'ModerationAppeal',
      entityId: appeal.id,
      metadata: { appealPublicId: appeal.publicId },
    });
    return { withdrawn: true, publicId: appeal.publicId };
  }

  async appealQueue(query: ListModerationAppealsQueryDto) {
    const where: Prisma.ModerationAppealWhereInput = query.status
      ? { status: query.status }
      : {};
    const skip = (query.page - 1) * query.limit;
    const [items, total] = await this.prisma.$transaction([
      this.prisma.moderationAppeal.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { submittedAt: 'asc' },
        select: {
          publicId: true,
          status: true,
          reason: true,
          submittedAt: true,
          reviewStartedAt: true,
          resolvedAt: true,
          appellant: {
            select: {
              publicId: true,
              profile: { select: { displayName: true, fullName: true } },
            },
          },
          reviewer: { select: { publicId: true } },
          report: {
            select: {
              publicId: true,
              targetType: true,
              reason: true,
              resolutionAction: true,
              resolvedAt: true,
              overturnedAt: true,
            },
          },
        },
      }),
      this.prisma.moderationAppeal.count({ where }),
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

  async reviewAppeal(
    publicId: string,
    reviewerId: string,
    dto: ReviewModerationAppealDto,
  ) {
    if (!['IN_REVIEW', 'UPHELD', 'OVERTURNED'].includes(dto.status)) {
      throw new BadRequestException('Unsupported appeal status transition');
    }
    const appeal = await this.prisma.moderationAppeal.findUnique({
      where: { publicId },
      include: {
        report: {
          include: {
            subjectUser: { select: { id: true, status: true } },
            directMessage: {
              select: { id: true, body: true, deletedAt: true },
            },
            memberGroup: { select: { id: true, status: true } },
            duaRequest: { select: { id: true, status: true } },
          },
        },
      },
    });
    if (!appeal) throw new NotFoundException('Appeal not found');
    if (['UPHELD', 'OVERTURNED', 'WITHDRAWN'].includes(appeal.status)) {
      throw new BadRequestException('Finalized appeals cannot be changed');
    }
    if (appeal.reviewerId && appeal.reviewerId !== reviewerId) {
      throw new ForbiddenException('Appeal is assigned to another reviewer');
    }

    const now = new Date();
    if (dto.status === 'IN_REVIEW') {
      const updated = await this.prisma.moderationAppeal.update({
        where: { id: appeal.id },
        data: {
          status: 'IN_REVIEW',
          reviewerId,
          reviewerNote: this.nullableTrim(dto.reviewerNote),
          reviewStartedAt: appeal.reviewStartedAt ?? now,
        },
      });
      await this.appealAudit(
        reviewerId,
        appeal.id,
        appeal.publicId,
        'APPEAL_REVIEW_STARTED',
      );
      return updated;
    }

    if (dto.status === 'OVERTURNED') {
      if (appeal.report.overturnedAt) {
        throw new BadRequestException(
          'Moderation decision is already overturned',
        );
      }
      await this.reverseResolution(appeal.report);
      await this.removeStrike(
        appeal.report.subjectUserId,
        appeal.report.resolutionAction,
      );
      await this.prisma.abuseReport.update({
        where: { id: appeal.report.id },
        data: {
          overturnedAt: now,
          overturnedById: reviewerId,
          overturnReason: this.nullableTrim(dto.reviewerNote),
        },
      });
    }

    const updated = await this.prisma.moderationAppeal.update({
      where: { id: appeal.id },
      data: {
        status: dto.status,
        reviewerId,
        reviewerNote: this.nullableTrim(dto.reviewerNote),
        reviewStartedAt: appeal.reviewStartedAt ?? now,
        resolvedAt: now,
      },
    });
    await this.appealAudit(
      reviewerId,
      appeal.id,
      appeal.publicId,
      'APPEAL_FINALIZED',
      {
        status: dto.status,
        reportPublicId: appeal.report.publicId,
      },
    );
    return updated;
  }

  async riskProfiles(query: ListModerationRiskQueryDto) {
    const where: Prisma.UserModerationProfileWhereInput = query.riskLevel
      ? { riskLevel: query.riskLevel }
      : {};
    const skip = (query.page - 1) * query.limit;
    const [items, total] = await this.prisma.$transaction([
      this.prisma.userModerationProfile.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: [{ strikeScore: 'desc' }, { lastIncidentAt: 'desc' }],
        include: {
          user: {
            select: {
              publicId: true,
              status: true,
              profile: { select: { displayName: true, fullName: true } },
            },
          },
        },
      }),
      this.prisma.userModerationProfile.count({ where }),
    ]);
    return {
      items: items.map((item) => ({
        user: {
          publicId: item.user.publicId,
          displayName:
            item.user.profile?.displayName ??
            item.user.profile?.fullName ??
            'عضو السعد',
          status: item.user.status,
        },
        strikeScore: item.strikeScore,
        riskLevel: item.riskLevel,
        resolvedReports: item.resolvedReports,
        warnings: item.warnings,
        contentRemovals: item.contentRemovals,
        suspensions: item.suspensions,
        groupArchives: item.groupArchives,
        overturnedActions: item.overturnedActions,
        lastIncidentAt: item.lastIncidentAt,
      })),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        pages: Math.ceil(total / query.limit),
      },
    };
  }

  private async reportForDecision(publicId: string) {
    const report = await this.prisma.abuseReport.findUnique({
      where: { publicId },
      select: {
        id: true,
        publicId: true,
        status: true,
        targetType: true,
        reviewerId: true,
        assignedAt: true,
        reviewStartedAt: true,
        assignmentDueAt: true,
        subjectUserId: true,
        reportedUserId: true,
        directMessageId: true,
        memberGroupId: true,
        duaRequestId: true,
        subjectUser: {
          select: { id: true, status: true, lockedUntil: true },
        },
        directMessage: {
          select: { id: true, senderId: true, body: true, deletedAt: true },
        },
        memberGroup: {
          select: { id: true, ownerId: true, status: true },
        },
        duaRequest: {
          select: { id: true, authorId: true, status: true },
        },
      },
    });
    if (!report || !report.subjectUserId || !report.subjectUser) {
      throw new NotFoundException('Report not found');
    }
    return {
      ...report,
      subjectUserId: report.subjectUserId,
      subjectUser: report.subjectUser,
    };
  }

  private async captureResolutionSnapshot(
    report: Awaited<
      ReturnType<ModerationWorkflowService['reportForDecision']>
    >,
    action: ModerationResolutionAction,
  ): Promise<Record<string, unknown>> {
    if (action === 'CONTENT_REMOVED') {
      if (report.duaRequest) {
        return { action, status: report.duaRequest.status };
      }
      if (!report.directMessage) {
        throw new BadRequestException(
          'Content removal requires a message or prayer request report',
        );
      }
      return {
        action,
        body: report.directMessage.body,
        deletedAt: report.directMessage.deletedAt?.toISOString() ?? null,
      };
    }
    if (action === 'GROUP_ARCHIVED') {
      if (!report.memberGroup) {
        throw new BadRequestException(
          'Group archiving requires a group report',
        );
      }
      return { action, status: report.memberGroup.status };
    }
    if (action === 'USER_SUSPENDED') {
      return {
        action,
        status: report.subjectUser.status,
        lockedUntil: report.subjectUser.lockedUntil?.toISOString() ?? null,
      };
    }
    return { action };
  }

  private async applyResolution(
    report: Awaited<
      ReturnType<ModerationWorkflowService['reportForDecision']>
    >,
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
        throw new BadRequestException(
          'Group archiving requires a group report',
        );
      }
      await this.prisma.memberGroup.update({
        where: { id: report.memberGroupId },
        data: { status: 'ARCHIVED' },
      });
      return;
    }
    if (action === 'USER_SUSPENDED') {
      await this.prisma.$transaction([
        this.prisma.user.update({
          where: { id: report.subjectUserId },
          data: { status: 'SUSPENDED', lockedUntil: null },
        }),
        this.prisma.userSession.updateMany({
          where: { userId: report.subjectUserId, status: 'ACTIVE' },
          data: {
            status: 'REVOKED',
            revokedAt: new Date(),
            revokeReason: 'moderation_suspension',
          },
        }),
      ]);
    }
  }

  private async reverseResolution(report: {
    id: string;
    publicId: string;
    subjectUserId: string | null;
    resolutionAction: ModerationResolutionAction | null;
    resolutionSnapshot: Prisma.JsonValue | null;
    directMessageId: string | null;
    memberGroupId: string | null;
    duaRequestId: string | null;
  }) {
    if (!report.subjectUserId || !report.resolutionAction) {
      throw new BadRequestException('Moderation decision is not reversible');
    }
    const snapshot = this.jsonObject(report.resolutionSnapshot);
    const action = report.resolutionAction;

    if (action === 'CONTENT_REMOVED') {
      if (report.duaRequestId) {
        if (!['OPEN', 'ANSWERED', 'CLOSED'].includes(String(snapshot.status))) {
          throw new BadRequestException(
            'Prayer request restoration snapshot is unavailable',
          );
        }
        await this.prisma.duaRequest.update({
          where: { id: report.duaRequestId },
          data: {
            status: snapshot.status as 'OPEN' | 'ANSWERED' | 'CLOSED',
          },
        });
        return;
      }
      if (!report.directMessageId || typeof snapshot.body !== 'string') {
        throw new BadRequestException(
          'Message restoration snapshot is unavailable',
        );
      }
      await this.prisma.directMessage.update({
        where: { id: report.directMessageId },
        data: {
          body: snapshot.body,
          deletedAt:
            typeof snapshot.deletedAt === 'string'
              ? new Date(snapshot.deletedAt)
              : null,
        },
      });
      return;
    }
    if (action === 'GROUP_ARCHIVED') {
      if (!report.memberGroupId || snapshot.status !== 'ACTIVE') {
        throw new BadRequestException(
          'Group restoration snapshot is unavailable',
        );
      }
      await this.prisma.memberGroup.update({
        where: { id: report.memberGroupId },
        data: { status: 'ACTIVE' },
      });
      return;
    }
    if (action === 'USER_SUSPENDED') {
      const previousStatus = snapshot.status;
      if (
        ![
          'PENDING',
          'ACTIVE',
          'SUSPENDED',
          'BLOCKED',
          'DEACTIVATED',
        ].includes(String(previousStatus))
      ) {
        throw new BadRequestException(
          'User restoration snapshot is unavailable',
        );
      }
      await this.prisma.user.update({
        where: { id: report.subjectUserId },
        data: {
          status: previousStatus as
            | 'PENDING'
            | 'ACTIVE'
            | 'SUSPENDED'
            | 'BLOCKED'
            | 'DEACTIVATED',
          lockedUntil:
            typeof snapshot.lockedUntil === 'string'
              ? new Date(snapshot.lockedUntil)
              : null,
        },
      });
    }
  }

  private async addStrike(
    userId: string,
    action: ModerationResolutionAction,
    incidentAt: Date,
  ) {
    const weight = this.actionWeight(action);
    if (weight === 0) return;
    await this.prisma.$transaction(async (tx) => {
      const current = await tx.userModerationProfile.upsert({
        where: { userId },
        create: { userId },
        update: {},
      });
      const nextScore = current.strikeScore + weight;
      await tx.userModerationProfile.update({
        where: { userId },
        data: {
          strikeScore: nextScore,
          riskLevel: this.riskLevel(nextScore),
          resolvedReports: current.resolvedReports + 1,
          warnings: current.warnings + (action === 'WARNING' ? 1 : 0),
          contentRemovals:
            current.contentRemovals +
            (action === 'CONTENT_REMOVED' ? 1 : 0),
          suspensions:
            current.suspensions +
            (action === 'USER_SUSPENDED' ? 1 : 0),
          groupArchives:
            current.groupArchives +
            (action === 'GROUP_ARCHIVED' ? 1 : 0),
          lastIncidentAt: incidentAt,
        },
      });
    });
  }

  private async removeStrike(
    userId: string | null,
    action: ModerationResolutionAction | null,
  ) {
    if (!userId || !action) return;
    const weight = this.actionWeight(action);
    if (weight === 0) return;
    await this.prisma.$transaction(async (tx) => {
      const current = await tx.userModerationProfile.findUnique({
        where: { userId },
      });
      if (!current) return;
      const nextScore = Math.max(0, current.strikeScore - weight);
      await tx.userModerationProfile.update({
        where: { userId },
        data: {
          strikeScore: nextScore,
          riskLevel: this.riskLevel(nextScore),
          resolvedReports: Math.max(0, current.resolvedReports - 1),
          warnings: Math.max(
            0,
            current.warnings - (action === 'WARNING' ? 1 : 0),
          ),
          contentRemovals: Math.max(
            0,
            current.contentRemovals -
              (action === 'CONTENT_REMOVED' ? 1 : 0),
          ),
          suspensions: Math.max(
            0,
            current.suspensions -
              (action === 'USER_SUSPENDED' ? 1 : 0),
          ),
          groupArchives: Math.max(
            0,
            current.groupArchives -
              (action === 'GROUP_ARCHIVED' ? 1 : 0),
          ),
          overturnedActions: current.overturnedActions + 1,
        },
      });
    });
  }

  private actionWeight(action: ModerationResolutionAction): number {
    if (action === 'WARNING') return 1;
    if (action === 'CONTENT_REMOVED') return 2;
    if (action === 'GROUP_ARCHIVED') return 3;
    if (action === 'USER_SUSPENDED') return 5;
    return 0;
  }

  private riskLevel(score: number): ModerationRiskLevel {
    if (score >= 10) return 'CRITICAL';
    if (score >= 6) return 'HIGH';
    if (score >= 3) return 'MEDIUM';
    return 'LOW';
  }

  private assertReportOpen(status: string) {
    if (['RESOLVED', 'DISMISSED'].includes(status)) {
      throw new BadRequestException('Finalized reports cannot be changed');
    }
  }

  private reportAssignmentSelect() {
    return {
      publicId: true,
      status: true,
      assignedAt: true,
      reviewStartedAt: true,
      assignmentDueAt: true,
      reviewer: {
        select: {
          publicId: true,
          profile: { select: { displayName: true, fullName: true } },
        },
      },
    } as const;
  }

  private memberAppealSelect() {
    return {
      id: true,
      publicId: true,
      status: true,
      reason: true,
      submittedAt: true,
      reviewStartedAt: true,
      resolvedAt: true,
      reviewerNote: true,
      report: {
        select: {
          publicId: true,
          targetType: true,
          reason: true,
          resolutionAction: true,
          resolvedAt: true,
          overturnedAt: true,
        },
      },
    } as const;
  }

  private safeMemberAppeal(appeal: {
    id: string;
    publicId: string;
    status: ModerationAppealStatus;
    reason: string;
    submittedAt: Date;
    reviewStartedAt: Date | null;
    resolvedAt: Date | null;
    reviewerNote: string | null;
    report: {
      publicId: string;
      targetType: string;
      reason: string;
      resolutionAction: string | null;
      resolvedAt: Date | null;
      overturnedAt: Date | null;
    };
  }) {
    return {
      publicId: appeal.publicId,
      status: appeal.status,
      reason: appeal.reason,
      submittedAt: appeal.submittedAt,
      reviewStartedAt: appeal.reviewStartedAt,
      resolvedAt: appeal.resolvedAt,
      outcomeNote: ['UPHELD', 'OVERTURNED'].includes(appeal.status)
        ? appeal.reviewerNote
        : null,
      report: appeal.report,
    };
  }

  private jsonObject(value: Prisma.JsonValue | null): Record<string, unknown> {
    return value && typeof value === 'object' && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};
  }

  private assignmentAudit(
    actorId: string,
    reportId: string,
    reportPublicId: string,
    action: string,
    metadata: Record<string, unknown>,
  ) {
    return this.audit.write({
      actorId,
      module: 'MODERATION',
      action,
      entityType: 'AbuseReport',
      entityId: reportId,
      metadata: { reportPublicId, ...metadata },
    });
  }

  private reviewAudit(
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

  private appealAudit(
    reviewerId: string,
    appealId: string,
    appealPublicId: string,
    action: string,
    metadata: Record<string, unknown> = {},
  ) {
    return this.audit.write({
      actorId: reviewerId,
      module: 'MODERATION',
      action,
      entityType: 'ModerationAppeal',
      entityId: appealId,
      metadata: { appealPublicId, ...metadata },
    });
  }

  private nullableTrim(value?: string): string | null | undefined {
    if (value === undefined) return undefined;
    const trimmed = value.trim();
    return trimmed || null;
  }

  private hoursFrom(value: Date, hours: number): Date {
    return new Date(value.getTime() + hours * 60 * 60_000);
  }

  private publicId(prefix: 'apl'): string {
    return `${prefix}_${randomBytes(10).toString('hex')}`.slice(0, 20);
  }
}
