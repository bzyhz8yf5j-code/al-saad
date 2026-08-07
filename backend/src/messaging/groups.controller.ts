import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../auth/jwt-auth.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateMemberGroupDto } from './dto/create-member-group.dto';
import { InviteMemberToGroupDto } from './dto/invite-member-to-group.dto';
import { GroupsService } from './groups.service';

@UseGuards(JwtAuthGuard)
@Controller('groups')
export class GroupsController {
  constructor(private readonly groups: GroupsService) {}

  @Post()
  create(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreateMemberGroupDto,
  ) {
    return this.groups.createGroup(request.auth.sub, dto);
  }

  @Get()
  list(@Req() request: AuthenticatedRequest) {
    return this.groups.listGroups(request.auth.sub);
  }

  @Get(':groupPublicId')
  detail(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
  ) {
    return this.groups.groupDetail(request.auth.sub, groupPublicId);
  }

  @Post(':groupPublicId/invitations/:memberPublicId')
  invite(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
    @Param('memberPublicId') memberPublicId: string,
    @Body() dto: InviteMemberToGroupDto,
  ) {
    return this.groups.inviteMember(
      request.auth.sub,
      groupPublicId,
      memberPublicId,
      dto,
    );
  }

  @Delete(':groupPublicId/invitations/:invitationPublicId')
  cancelInvitation(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
    @Param('invitationPublicId') invitationPublicId: string,
  ) {
    return this.groups.cancelInvitation(
      request.auth.sub,
      groupPublicId,
      invitationPublicId,
    );
  }
}
