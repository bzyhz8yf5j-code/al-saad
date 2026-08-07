import {
  Controller,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../auth/jwt-auth.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { GroupsService } from './groups.service';

@UseGuards(JwtAuthGuard)
@Controller('group-invitations')
export class GroupInvitationsController {
  constructor(private readonly groups: GroupsService) {}

  @Get()
  incoming(@Req() request: AuthenticatedRequest) {
    return this.groups.incomingInvitations(request.auth.sub);
  }

  @Post(':invitationPublicId/accept')
  accept(
    @Req() request: AuthenticatedRequest,
    @Param('invitationPublicId') invitationPublicId: string,
  ) {
    return this.groups.acceptInvitation(
      request.auth.sub,
      invitationPublicId,
    );
  }

  @Post(':invitationPublicId/decline')
  decline(
    @Req() request: AuthenticatedRequest,
    @Param('invitationPublicId') invitationPublicId: string,
  ) {
    return this.groups.declineInvitation(
      request.auth.sub,
      invitationPublicId,
    );
  }
}
