import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../auth/jwt-auth.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateMosqueLocationDto } from './dto/create-mosque-location.dto';
import { NearbyMosquesService } from './nearby-mosques.service';

@UseGuards(JwtAuthGuard)
@Controller('mosques')
export class NearbyMosquesController {
  constructor(private readonly nearby: NearbyMosquesService) {}

  @Get('recent')
  recent(
    @Req() request: AuthenticatedRequest,
    @Query('limit') limit?: string,
  ) {
    return this.nearby.recent(request.auth.sub, limit);
  }

  @Get('nearby')
  nearbyList(
    @Req() request: AuthenticatedRequest,
    @Query('lat') latitude?: string,
    @Query('lng') longitude?: string,
    @Query('radiusKm') radiusKm?: string,
    @Query('limit') limit?: string,
  ) {
    return this.nearby.nearby(
      request.auth.sub,
      latitude,
      longitude,
      radiusKm,
      limit,
    );
  }

  @Post()
  create(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreateMosqueLocationDto,
  ) {
    return this.nearby.create(request.auth.sub, dto);
  }

  @Post(':mosquePublicId/confirm')
  confirm(
    @Req() request: AuthenticatedRequest,
    @Param('mosquePublicId') mosquePublicId: string,
  ) {
    return this.nearby.confirm(request.auth.sub, mosquePublicId);
  }
}
