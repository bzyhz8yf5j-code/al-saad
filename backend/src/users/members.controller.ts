import {
  Controller,
  Get,
  Param,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import {
  OptionalJwtAuthGuard,
  type OptionalAuthenticatedRequest,
} from '../auth/optional-jwt-auth.guard';
import { UsersService } from './users.service';

@UseGuards(OptionalJwtAuthGuard)
@Controller('members')
export class MembersController {
  constructor(private readonly users: UsersService) {}

  @Get(':publicId')
  profile(
    @Param('publicId') publicId: string,
    @Req() request: OptionalAuthenticatedRequest,
  ) {
    return this.users.publicMemberProfile(publicId, request.auth?.sub);
  }

  @Get(':publicId/avatar')
  async avatar(
    @Param('publicId') publicId: string,
    @Req() request: OptionalAuthenticatedRequest,
    @Res() response: Response,
  ) {
    const { file, buffer } = await this.users.memberAvatar(
      publicId,
      request.auth?.sub,
    );
    response.setHeader('Content-Type', file.mimeType);
    response.setHeader('Content-Length', buffer.length);
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.send(buffer);
  }
}
