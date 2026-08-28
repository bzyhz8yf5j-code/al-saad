import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

const APPEAL_WINDOW_DAYS = 14;

@Injectable()
export class MemberModerationService {
  constructor(private readonly prisma: PrismaService) {}

  async listOwnDecisions(subjectUserId: string) {
    const reports = await this.prisma.abuseReport.findMany({
      where: {
        subjectUserId,
        status: 'RESOLVED',
      },
      orderBy: { resolvedAt: 'desc' },
      take: 100,
      select: {
        publicId: true,
        targetType: true,
        reason: true,
        status: true,
        resolutionAction: true,
        resolvedAt: true,
        overturnedAt: true,
        reportedUser: { select: { publicId: true } },
        directMessage: { select: { publicId: true } },
        memberGroup: { select: { publicId: true, name: true } },
        duaRequest: { select: { publicId: true, category: true } },
        appeal: { select: { publicId: true, status: true } },
      },
    });

    const now = Date.now();
    return reports
      .filter((report) => report.resolutionAction !== null)
      .map((report) => {
        const appealDeadline = report.resolvedAt
          ? new Date(
              report.resolvedAt.getTime() +
                APPEAL_WINDOW_DAYS * 24 * 60 * 60_000,
            )
          : null;
        const appealEligible = Boolean(
          report.resolutionAction &&
            report.resolutionAction !== 'NONE' &&
            report.resolvedAt &&
            !report.overturnedAt &&
            !report.appeal &&
            appealDeadline &&
            appealDeadline.getTime() >= now,
        );

        return {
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
          status: report.status,
          resolutionAction: report.resolutionAction,
          resolvedAt: report.resolvedAt,
          overturnedAt: report.overturnedAt,
          appeal: report.appeal,
          appealDeadline,
          appealEligible,
        };
      });
  }
}
