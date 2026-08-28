import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../auth/jwt-auth.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateDuaRequestDto } from './dto/create-dua-request.dto';
import { UpdateDuaRequestStatusDto } from './dto/update-dua-request-status.dto';
import { DuaBoxService } from './dua-box.service';

@UseGuards(JwtAuthGuard)
@Controller('dua-requests')
export class DuaBoxController {
  constructor(private readonly duaBox: DuaBoxService) {}

  @Post()
  create(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreateDuaRequestDto,
  ) {
    return this.duaBox.create(request.auth.sub, dto);
  }

  @Get('feed')
  feed(@Req() request: AuthenticatedRequest) {
    return this.duaBox.listFeed(request.auth.sub);
  }

  @Get('me')
  mine(@Req() request: AuthenticatedRequest) {
    return this.duaBox.listMine(request.auth.sub);
  }

  @Get('saved')
  saved(@Req() request: AuthenticatedRequest) {
    return this.duaBox.listSaved(request.auth.sub);
  }

  @Post(':requestPublicId/prayers')
  pray(
    @Req() request: AuthenticatedRequest,
    @Param('requestPublicId') requestPublicId: string,
  ) {
    return this.duaBox.pray(request.auth.sub, requestPublicId);
  }

  @Post(':requestPublicId/saves')
  save(
    @Req() request: AuthenticatedRequest,
    @Param('requestPublicId') requestPublicId: string,
  ) {
    return this.duaBox.save(request.auth.sub, requestPublicId);
  }

  @Delete(':requestPublicId/saves')
  unsave(
    @Req() request: AuthenticatedRequest,
    @Param('requestPublicId') requestPublicId: string,
  ) {
    return this.duaBox.unsave(request.auth.sub, requestPublicId);
  }

  @Patch(':requestPublicId/status')
  updateStatus(
    @Req() request: AuthenticatedRequest,
    @Param('requestPublicId') requestPublicId: string,
    @Body() dto: UpdateDuaRequestStatusDto,
  ) {
    return this.duaBox.updateStatus(
      request.auth.sub,
      requestPublicId,
      dto.status,
    );
  }
}
