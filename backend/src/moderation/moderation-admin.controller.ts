import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../auth/jwt-auth.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RequirePermissions } from '../rbac/permissions.decorator';
import { PermissionsGuard } from '../rbac/permissions.guard';
import { AssignModerationReportDto } from './dto/assign-moderation-report.dto';
import { ListModerationAppealsQueryDto } from './dto/list-moderation-appeals-query.dto';
import { ListModerationReportsQueryDto } from './dto/list-moderation-reports-query.dto';
import { ListModerationRiskQueryDto } from './dto/list-moderation-risk-query.dto';
import { ReviewAbuseReportDto } from './dto/review-abuse-report.dto';
import { ReviewModerationAppealDto } from './dto/review-moderation-appeal.dto';
import { ModerationService } from './moderation.service';
import { ModerationWorkflowService } from './moderation-workflow.service';

@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('admin/moderation')
export class ModerationAdminController {
  constructor(
    private readonly moderation: ModerationService,
    private readonly workflow: ModerationWorkflowService,
  ) {}

  @RequirePermissions('reports.read')
  @Get('summary')
  summary() {
    return this.moderation.summary();
  }

  @RequirePermissions('reports.read')
  @Get('workload')
  workload() {
    return this.workflow.workload();
  }

  @RequirePermissions('reports.read')
  @Get('reports')
  reports(@Query() query: ListModerationReportsQueryDto) {
    return this.moderation.queue(query);
  }

  @RequirePermissions('reports.read')
  @Get('reports/:publicId')
  report(@Param('publicId') publicId: string) {
    return this.moderation.detail(publicId);
  }

  @RequirePermissions('reports.manage')
  @Post('reports/:publicId/claim')
  claim(
    @Param('publicId') publicId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.workflow.claimReport(publicId, request.auth.sub);
  }

  @RequirePermissions('reports.assign')
  @Patch('reports/:publicId/assignment')
  assign(
    @Param('publicId') publicId: string,
    @Req() request: AuthenticatedRequest,
    @Body() dto: AssignModerationReportDto,
  ) {
    return this.workflow.assignReport(publicId, request.auth.sub, dto);
  }

  @RequirePermissions('reports.assign')
  @Delete('reports/:publicId/assignment')
  release(
    @Param('publicId') publicId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.workflow.releaseAssignment(publicId, request.auth.sub);
  }

  @RequirePermissions('reports.manage')
  @Patch('reports/:publicId')
  review(
    @Param('publicId') publicId: string,
    @Req() request: AuthenticatedRequest,
    @Body() dto: ReviewAbuseReportDto,
  ) {
    return this.workflow.reviewReport(publicId, request.auth.sub, dto);
  }

  @RequirePermissions('appeals.read')
  @Get('appeals')
  appeals(@Query() query: ListModerationAppealsQueryDto) {
    return this.workflow.appealQueue(query);
  }

  @RequirePermissions('appeals.manage')
  @Patch('appeals/:publicId')
  reviewAppeal(
    @Param('publicId') publicId: string,
    @Req() request: AuthenticatedRequest,
    @Body() dto: ReviewModerationAppealDto,
  ) {
    return this.workflow.reviewAppeal(publicId, request.auth.sub, dto);
  }

  @RequirePermissions('moderation.risk.read')
  @Get('risk-profiles')
  riskProfiles(@Query() query: ListModerationRiskQueryDto) {
    return this.workflow.riskProfiles(query);
  }
}
