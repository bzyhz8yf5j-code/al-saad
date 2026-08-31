import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Req,
  Res,
  UnsupportedMediaTypeException,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import type { AuthenticatedRequest } from '../auth/jwt-auth.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UploadFileDto } from './dto/upload-file.dto';
import { MediaService } from './media.service';

@Controller('media')
export class MediaController {
  constructor(private readonly media: MediaService) {}

  @UseGuards(JwtAuthGuard)
  @Post()
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 15 * 1024 * 1024 } }))
  upload(
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: UploadFileDto,
    @Req() request: AuthenticatedRequest,
  ) {
    if (file?.mimetype.startsWith('video/')) {
      throw new UnsupportedMediaTypeException(
        'Video uploads are only supported for member stories',
      );
    }
    return this.media.upload(request.auth.sub, file, dto.visibility);
  }

  @UseGuards(JwtAuthGuard)
  @Get('mine')
  mine(@Req() request: AuthenticatedRequest) {
    return this.media.listMine(request.auth.sub);
  }

  @UseGuards(JwtAuthGuard)
  @Get(':publicId')
  async download(
    @Param('publicId') publicId: string,
    @Req() request: AuthenticatedRequest,
    @Res() response: Response,
  ) {
    const requesterId = request.auth?.sub;
    const { file, buffer } = await this.media.read(publicId, requesterId);
    response.setHeader('Content-Type', file.mimeType);
    response.setHeader('Content-Length', buffer.length);
    response.setHeader(
      'Content-Disposition',
      `inline; filename*=UTF-8''${encodeURIComponent(file.originalName)}`,
    );
    response.send(buffer);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':publicId')
  async remove(
    @Param('publicId') publicId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    await this.media.remove(publicId, request.auth.sub);
    return { deleted: true };
  }
}
