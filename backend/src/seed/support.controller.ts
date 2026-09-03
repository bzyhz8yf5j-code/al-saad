import { Body, Controller, Get, Post, Query, Req, UseGuards } from '@nestjs/common';
import type { AuthenticatedRequest } from '../auth/jwt-auth.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateSupportRequestDto } from './dto/create-support-request.dto';
import { SaadSeedService } from './saad-seed.service';

@UseGuards(JwtAuthGuard)
@Controller('support')
export class SupportController {
  constructor(private readonly seeds: SaadSeedService) {}

  @Get('requests')
  mine(
    @Req() request: AuthenticatedRequest,
    @Query('limit') limit?: string,
  ) {
    return this.seeds.listSupportMine(request.auth.sub, limit);
  }

  @Post('requests')
  create(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreateSupportRequestDto,
  ) {
    return this.seeds.createSupportRequest(request.auth.sub, dto);
  }
}
