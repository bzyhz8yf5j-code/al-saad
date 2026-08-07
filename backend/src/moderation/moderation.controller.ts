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
  reportUser(
    @Req() request: AuthenticatedRequest,
    @Param('publicId') publicId: string,
    @Body() dto: CreateAbuseReportDto,
  ) {
    return this.moderation.reportUser(request.auth.sub, publicId, dto);
  }

  @Post('messages/:publicId')
  reportMessage(
    @Req() request: AuthenticatedRequest,
    @Param('publicId') publicId: string,
    @Body() dto: CreateAbuseReportDto,
  ) {
    return this.moderation.reportMessage(request.auth.sub, publicId, dto);
  }

  @Post('groups/:publicId')
  reportGroup(
    @Req() request: AuthenticatedRequest,
    @Param('publicId') publicId: string,
    @Body() dto: CreateAbuseReportDto,
  ) {
    return this.moderation.reportGroup(request.auth.sub, publicId, dto);
  }

  @Get('me')
  listOwn(@Req() request: AuthenticatedRequest) {
    return this.moderation.listOwn(request.auth.sub);
  }
}
