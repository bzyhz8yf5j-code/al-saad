import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import type { AuthenticatedRequest } from '../auth/jwt-auth.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateAbuseReportDto } from './dto/create-abuse-report.dto';
import { ModerationService } from './moderation.service';

@UseGuards(JwtAuthGuard)
@Controller('reports')
export class ModerationController {
  constructor(private readonly moderation: ModerationService) {}

  @Post('users/:publicId')
  async reportUser(
    @Req() request: AuthenticatedRequest,
    @Param('publicId') publicId: string,
    @Body() dto: CreateAbuseReportDto,
  ) {
    return this.safeReport(
      await this.moderation.reportUser(request.auth.sub, publicId, dto),
    );
  }

  @Post('messages/:publicId')
  async reportMessage(
    @Req() request: AuthenticatedRequest,
    @Param('publicId') publicId: string,
    @Body() dto: CreateAbuseReportDto,
  ) {
    return this.safeReport(
      await this.moderation.reportMessage(request.auth.sub, publicId, dto),
    );
  }

  @Post('groups/:publicId')
  async reportGroup(
    @Req() request: AuthenticatedRequest,
    @Param('publicId') publicId: string,
    @Body() dto: CreateAbuseReportDto,
  ) {
    return this.safeReport(
      await this.moderation.reportGroup(request.auth.sub, publicId, dto),
    );
  }

  @Get('me')
  async listOwn(@Req() request: AuthenticatedRequest) {
    const reports = await this.moderation.listOwn(request.auth.sub);
    return reports.map(({ moderatorNote: _internalNote, ...report }) => report);
  }

  private safeReport(report: {
    publicId: string;
    targetType: string;
    reason: string;
    status: string;
    priority: string;
    createdAt: Date;
    duplicate: boolean;
  }) {
    return {
      publicId: report.publicId,
      targetType: report.targetType,
      reason: report.reason,
      status: report.status,
      priority: report.priority,
      duplicate: report.duplicate,
      createdAt: report.createdAt,
    };
  }
}
