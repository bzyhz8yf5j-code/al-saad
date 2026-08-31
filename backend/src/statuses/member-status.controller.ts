import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Req,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import type { AuthenticatedRequest } from '../auth/jwt-auth.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateMemberStatusDto } from './dto/create-member-status.dto';
import { CreateMemberStatusMediaDto } from './dto/create-member-status-media.dto';
import { MemberStatusService } from './member-status.service';

@UseGuards(JwtAuthGuard)
@Controller('statuses')
export class MemberStatusController {
  constructor(private readonly statuses: MemberStatusService) {}

  @Post()
  create(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreateMemberStatusDto,
  ) {
    return this.statuses.create(request.auth.sub, dto);
  }

  @Post('media')
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: 25 * 1024 * 1024 } }),
  )
  createWithMedia(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreateMemberStatusMediaDto,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.statuses.createWithMedia(request.auth.sub, dto, file);
  }

  @Get('feed')
  feed(@Req() request: AuthenticatedRequest) {
    return this.statuses.feed(request.auth.sub);
  }

  @Get('me')
  mine(@Req() request: AuthenticatedRequest) {
    return this.statuses.mine(request.auth.sub);
  }

  @Post(':publicId/view')
  markViewed(
    @Req() request: AuthenticatedRequest,
    @Param('publicId') publicId: string,
  ) {
    return this.statuses.markViewed(request.auth.sub, publicId);
  }

  @Get(':publicId/viewers')
  viewers(
    @Req() request: AuthenticatedRequest,
    @Param('publicId') publicId: string,
  ) {
    return this.statuses.viewers(request.auth.sub, publicId);
  }

  @Get(':publicId/media')
  async media(
    @Req() request: AuthenticatedRequest,
    @Param('publicId') publicId: string,
    @Res() response: Response,
  ) {
    const { file, buffer } = await this.statuses.readMedia(
      request.auth.sub,
      publicId,
    );
    response.setHeader('Content-Type', file.mimeType);
    response.setHeader('Content-Length', buffer.length);
    response.setHeader('Cache-Control', 'private, no-store, max-age=0');
    response.setHeader('Pragma', 'no-cache');
    response.setHeader(
      'Content-Disposition',
      `inline; filename*=UTF-8''${encodeURIComponent(file.originalName)}`,
    );
    response.send(buffer);
  }

  @Delete(':publicId')
  remove(
    @Req() request: AuthenticatedRequest,
    @Param('publicId') publicId: string,
  ) {
    return this.statuses.remove(request.auth.sub, publicId);
  }
}
