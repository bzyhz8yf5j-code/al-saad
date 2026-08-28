import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../auth/jwt-auth.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateAbuseReportDto } from './dto/create-abuse-report.dto';
import { CreateModerationAppealDto } from './dto/create-moderation-appeal.dto';
import { MemberModerationService } from './member-moderation.service';
import { ModerationService } from './moderation.service';
import { ModerationWorkflowService } from './moderation-workflow.service';

@UseGuards(JwtAuthGuard)
@Controller('reports')
export class ModerationController {
  constructor(
    private readonly moderation: ModerationService,
    private readonly workflow: ModerationWorkflowService,
    private readonly memberModeration: MemberModerationService,
  ) {}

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

  @Post('dua-requests/:publicId')
  async reportDuaRequest(
    @Req() request: AuthenticatedRequest,
    @Param('publicId') publicId: string,
    @Body() dto: CreateAbuseReportDto,
  ) {
    return this.safeReport(
      await this.moderation.reportDuaRequest(
        request.auth.sub,
        publicId,
        dto,
      ),
    );
  }

  @Get('me')
  async listOwn(@Req() request: AuthenticatedRequest) {
    const reports = await this.moderation.listOwn(request.auth.sub);
    return reports.map(({ moderatorNote: _internalNote, ...report }) => report);
  }

  @Get('decisions/me')
  decisions(@Req() request: AuthenticatedRequest) {
    return this.memberModeration.listOwnDecisions(request.auth.sub);
  }

  @Post('decisions/:reportPublicId/appeal')
  createAppeal(
    @Req() request: AuthenticatedRequest,
    @Param('reportPublicId') reportPublicId: string,
    @Body() dto: CreateModerationAppealDto,
  ) {
    return this.workflow.createAppeal(reportPublicId, request.auth.sub, dto);
  }

  @Get('appeals/me')
  appeals(@Req() request: AuthenticatedRequest) {
    return this.workflow.listOwnAppeals(request.auth.sub);
  }

  @Delete('appeals/:appealPublicId')
  withdrawAppeal(
    @Req() request: AuthenticatedRequest,
    @Param('appealPublicId') appealPublicId: string,
  ) {
    return this.workflow.withdrawAppeal(appealPublicId, request.auth.sub);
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
