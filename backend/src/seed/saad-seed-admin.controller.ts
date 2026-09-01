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
import { ReviewSaadSeedDto } from './dto/review-saad-seed.dto';
import { SaadSeedService } from './saad-seed.service';

@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('admin/saad-seeds')
export class SaadSeedAdminController {
  constructor(private readonly seeds: SaadSeedService) {}

  @RequirePermissions('admin.dashboard.read')
  @Get()
  list(
    @Query('status') status?: string,
    @Query('limit') limit?: string,
  ) {
    return this.seeds.listForReview(status, limit);
  }

  @RequirePermissions('users.manage')
  @Patch(':publicId/review')
  review(
    @Req() request: AuthenticatedRequest,
    @Param('publicId') publicId: string,
    @Body() dto: ReviewSaadSeedDto,
  ) {
    return this.seeds.review(request.auth.sub, publicId, dto);
  }
}
