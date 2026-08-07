import {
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
import { SearchMembersDto } from './dto/search-members.dto';
import { MemberInteractionsService } from './member-interactions.service';

@UseGuards(JwtAuthGuard)
@Controller('members')
export class MemberInteractionsController {
  constructor(private readonly interactions: MemberInteractionsService) {}

  @Get('search')
  search(
    @Req() request: AuthenticatedRequest,
    @Query() query: SearchMembersDto,
  ) {
    return this.interactions.search(request.auth.sub, query);
  }

  @Get(':publicId/capabilities')
  capabilities(
    @Req() request: AuthenticatedRequest,
    @Param('publicId') publicId: string,
  ) {
    return this.interactions.capabilities(request.auth.sub, publicId);
  }

  @Post(':publicId/interactions/direct-message/check')
  checkDirectMessage(
    @Req() request: AuthenticatedRequest,
    @Param('publicId') publicId: string,
  ) {
    return this.interactions.assertInteractionAllowed(
      request.auth.sub,
      publicId,
      'DIRECT_MESSAGE',
    );
  }

  @Post(':publicId/interactions/group-invite/check')
  checkGroupInvite(
    @Req() request: AuthenticatedRequest,
    @Param('publicId') publicId: string,
  ) {
    return this.interactions.assertInteractionAllowed(
      request.auth.sub,
      publicId,
      'GROUP_INVITE',
    );
  }
}
