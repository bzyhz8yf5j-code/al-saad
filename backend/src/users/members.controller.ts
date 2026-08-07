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
import { MemberInteractionsService } from './member-interactions.service';
import { UsersService } from './users.service';

@UseGuards(OptionalJwtAuthGuard)
@Controller('members')
export class MembersController {
  constructor(
    private readonly users: UsersService,
    private readonly interactions: MemberInteractionsService,
  ) {}

  @Get(':publicId')
  async profile(
    @Param('publicId') publicId: string,
    @Req() request: OptionalAuthenticatedRequest,
  ) {
    await this.interactions.assertProfileAccessible(
      request.auth?.sub,
      publicId,
    );
    const profile = await this.users.publicMemberProfile(
      publicId,
      request.auth?.sub,
    );

    if (!request.auth?.sub) return profile;
    const capabilities = await this.interactions.capabilities(
      request.auth.sub,
      publicId,
    );

    return {
      ...profile,
      canDirectMessage: capabilities.canDirectMessage,
      canInviteToGroup: capabilities.canInviteToGroup,
    };
  }

  @Get(':publicId/avatar')
  async avatar(
    @Param('publicId') publicId: string,
    @Req() request: OptionalAuthenticatedRequest,
    @Res() response: Response,
  ) {
    await this.interactions.assertProfileAccessible(
      request.auth?.sub,
      publicId,
    );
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
