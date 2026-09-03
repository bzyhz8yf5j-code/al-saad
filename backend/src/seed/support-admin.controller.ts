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
import { ReviewSupportRequestDto } from './dto/review-support-request.dto';
import { SaadSeedService } from './saad-seed.service';

@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('admin/support-requests')
export class SupportAdminController {
  constructor(private readonly seeds: SaadSeedService) {}

  @RequirePermissions('seeds.read')
  @Get()
  list(
    @Query('status') status?: string,
    @Query('limit') limit?: string,
  ) {
    return this.seeds.listSupportForReview(status, limit);
  }

  @RequirePermissions('seeds.manage')
  @Patch(':publicId/review')
  review(
    @Req() request: AuthenticatedRequest,
    @Param('publicId') publicId: string,
    @Body() dto: ReviewSupportRequestDto,
  ) {
    return this.seeds.reviewSupportRequest(request.auth.sub, publicId, {
      status: dto.status,
      moderatorNote: dto.response,
    });
  }
}
