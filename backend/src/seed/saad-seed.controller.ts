import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../auth/jwt-auth.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateSaadSeedDto } from './dto/create-saad-seed.dto';
import { SaadSeedService } from './saad-seed.service';

@UseGuards(JwtAuthGuard)
@Controller('saad-seeds')
export class SaadSeedController {
  constructor(private readonly seeds: SaadSeedService) {}

  @Get('me')
  mine(
    @Req() request: AuthenticatedRequest,
    @Query('limit') limit?: string,
  ) {
    return this.seeds.listMine(request.auth.sub, limit);
  }

  @Get('approved')
  approved(@Query('limit') limit?: string) {
    return this.seeds.listApproved(limit);
  }

  @Post()
  create(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreateSaadSeedDto,
  ) {
    return this.seeds.create(request.auth.sub, dto);
  }
}
