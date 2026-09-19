import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import type { AuthenticatedRequest } from '../auth/jwt-auth.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateMemorialDto } from './dto/create-memorial.dto';
import { UpdateMemorialStatusDto } from './dto/update-memorial-status.dto';
import { UpdateMemorialDto } from './dto/update-memorial.dto';
import { LastingLightPhotoService } from './lasting-light-photo.service';
import { LastingLightService } from './lasting-light.service';

@UseGuards(JwtAuthGuard)
@Controller('memorials')
export class LastingLightController {
  constructor(
    private readonly lastingLight: LastingLightService,
    private readonly photos: LastingLightPhotoService,
  ) {}

  @Post()
  create(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreateMemorialDto,
  ) {
    return this.lastingLight.create(request.auth.sub, dto);
  }

  @Patch(':memorialPublicId')
  update(
    @Req() request: AuthenticatedRequest,
    @Param('memorialPublicId') memorialPublicId: string,
    @Body() dto: UpdateMemorialDto,
  ) {
    return this.lastingLight.update(
      request.auth.sub,
      memorialPublicId,
      dto,
    );
  }

  @Delete(':memorialPublicId')
  delete(
    @Req() request: AuthenticatedRequest,
    @Param('memorialPublicId') memorialPublicId: string,
  ) {
    return this.lastingLight.delete(request.auth.sub, memorialPublicId);
  }

  @Get('feed')
  feed(@Req() request: AuthenticatedRequest) {
    return this.lastingLight.listFeed(request.auth.sub);
  }

  @Get('me')
  mine(@Req() request: AuthenticatedRequest) {
    return this.lastingLight.listMine(request.auth.sub);
  }

  @Get('photos/:photoPublicId')
  async photoByFileId(
    @Req() request: AuthenticatedRequest,
    @Param('photoPublicId') photoPublicId: string,
    @Res() response: Response,
  ) {
    const { file, buffer } = await this.photos.readByPublicFileId(
      request.auth.sub,
      photoPublicId,
    );
    response.setHeader('Content-Type', file.mimeType);
    response.setHeader('Content-Length', buffer.length);
    response.setHeader(
      'Content-Disposition',
      `inline; filename*=UTF-8''${encodeURIComponent(file.originalName)}`,
    );
    response.send(buffer);
  }

  @Get(':memorialPublicId/photo')
  async photo(
    @Req() request: AuthenticatedRequest,
    @Param('memorialPublicId') memorialPublicId: string,
    @Res() response: Response,
  ) {
    const { file, buffer } = await this.lastingLight.readPhoto(
      request.auth.sub,
      memorialPublicId,
    );
    response.setHeader('Content-Type', file.mimeType);
    response.setHeader('Content-Length', buffer.length);
    response.setHeader(
      'Content-Disposition',
      `inline; filename*=UTF-8''${encodeURIComponent(file.originalName)}`,
    );
    response.send(buffer);
  }

  @Post(':memorialPublicId/fatiha')
  fatiha(
    @Req() request: AuthenticatedRequest,
    @Param('memorialPublicId') memorialPublicId: string,
  ) {
    return this.lastingLight.readFatiha(request.auth.sub, memorialPublicId);
  }

  @Patch(':memorialPublicId/status')
  updateStatus(
    @Req() request: AuthenticatedRequest,
    @Param('memorialPublicId') memorialPublicId: string,
    @Body() dto: UpdateMemorialStatusDto,
  ) {
    return this.lastingLight.updateStatus(
      request.auth.sub,
      memorialPublicId,
      dto.status,
    );
  }
}
