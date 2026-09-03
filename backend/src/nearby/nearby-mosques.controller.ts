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
import { CreateMosqueLocationDto } from './dto/create-mosque-location.dto';
import { DirectoryMosqueDto } from './dto/directory-mosque.dto';
import { UpdateMosqueLocationDto } from './dto/update-mosque-location.dto';
import { NearbyMosquesService } from './nearby-mosques.service';

@UseGuards(JwtAuthGuard, PermissionsGuard)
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

  @Get('directory')
  directory(
    @Req() request: AuthenticatedRequest,
    @Query('lat') latitude?: string,
    @Query('lng') longitude?: string,
    @Query('radiusKm') radiusKm?: string,
    @Query('limit') limit?: string,
  ) {
    return this.nearby.discoverDirectory(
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

  @RequirePermissions('users.manage')
  @Post('directory/override')
  overrideDirectory(
    @Req() request: AuthenticatedRequest,
    @Body() dto: DirectoryMosqueDto,
  ) {
    return this.nearby.overrideDirectory(request.auth.sub, dto);
  }

  @RequirePermissions('users.manage')
  @Post('directory/hide')
  hideDirectory(
    @Req() request: AuthenticatedRequest,
    @Body() dto: DirectoryMosqueDto,
  ) {
    return this.nearby.hideDirectory(request.auth.sub, dto);
  }

  @Post(':mosquePublicId/confirm')
  confirm(
    @Req() request: AuthenticatedRequest,
    @Param('mosquePublicId') mosquePublicId: string,
  ) {
    return this.nearby.confirm(request.auth.sub, mosquePublicId);
  }

  @RequirePermissions('users.manage')
  @Patch(':mosquePublicId')
  update(
    @Req() request: AuthenticatedRequest,
    @Param('mosquePublicId') mosquePublicId: string,
    @Body() dto: UpdateMosqueLocationDto,
  ) {
    return this.nearby.update(request.auth.sub, mosquePublicId, dto);
  }

  @RequirePermissions('users.manage')
  @Delete(':mosquePublicId')
  archive(
    @Req() request: AuthenticatedRequest,
    @Param('mosquePublicId') mosquePublicId: string,
  ) {
    return this.nearby.archive(request.auth.sub, mosquePublicId);
  }
}
