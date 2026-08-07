import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../auth/jwt-auth.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RequirePermissions } from '../rbac/permissions.decorator';
import { PermissionsGuard } from '../rbac/permissions.guard';
import { ListModerationReportsQueryDto } from './dto/list-moderation-reports-query.dto';
import { ReviewAbuseReportDto } from './dto/review-abuse-report.dto';
import { ModerationService } from './moderation.service';

@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('admin/moderation')
export class ModerationAdminController {
  constructor(private readonly moderation: ModerationService) {}

  @RequirePermissions('reports.read')
  @Get('summary')
  summary() {
    return this.moderation.summary();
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
  @Patch('reports/:publicId')
  review(
    @Param('publicId') publicId: string,
    @Req() request: AuthenticatedRequest,
    @Body() dto: ReviewAbuseReportDto,
  ) {
    return this.moderation.review(publicId, request.auth.sub, dto);
  }
}
