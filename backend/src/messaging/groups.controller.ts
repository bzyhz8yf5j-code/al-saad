import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Query,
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
import { InteractionRateLimitService } from '../moderation/interaction-rate-limit.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMemberGroupDto } from './dto/create-member-group.dto';
import { InviteMemberToGroupDto } from './dto/invite-member-to-group.dto';
import { LiveSessionSignalDto } from './dto/live-session-signal.dto';
import { ReviewGroupRecitationDto } from './dto/review-group-recitation.dto';
import { SubmitGroupRecitationDto } from './dto/submit-group-recitation.dto';
import { UpdateGroupMemberRoleDto } from './dto/update-group-member-role.dto';
import { GroupsService } from './groups.service';
import { MajalisSfuService } from './majalis-sfu.service';

@UseGuards(JwtAuthGuard)
@Controller('groups')
export class GroupsController {
  constructor(
    private readonly groups: GroupsService,
    private readonly rateLimits: InteractionRateLimitService,
    private readonly prisma: PrismaService,
    private readonly sfu: MajalisSfuService,
  ) {}

  @Post()
  async create(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreateMemberGroupDto,
  ) {
    if (dto.audience && dto.audience !== 'MIXED') {
      const inferredGender = dto.audience === 'WOMEN' ? 'FEMALE' : 'MALE';
      await this.prisma.userProfile.updateMany({
        where: { userId: request.auth.sub, gender: 'UNSPECIFIED' },
        data: { gender: inferredGender },
      });
    }
    return this.groups.createGroup(request.auth.sub, dto);
  }

  @Get()
  list(@Req() request: AuthenticatedRequest) {
    return this.groups.listGroups(request.auth.sub);
  }

  @Get('discover')
  discover(@Req() request: AuthenticatedRequest) {
    return this.groups.discoverGroups(request.auth.sub);
  }

  @Post(':groupPublicId/join')
  join(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
  ) {
    return this.groups.joinOpenGroup(request.auth.sub, groupPublicId);
  }

  @Get(':groupPublicId/live-session')
  liveSession(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
  ) {
    return this.groups.liveSession(request.auth.sub, groupPublicId);
  }

  @Post(':groupPublicId/live-session/start')
  startLiveSession(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
  ) {
    return this.groups.startLiveSession(request.auth.sub, groupPublicId);
  }

  @Post(':groupPublicId/live-session/join')
  joinLiveSession(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
  ) {
    return this.groups.joinLiveSession(request.auth.sub, groupPublicId);
  }

  @Post(':groupPublicId/live-session/leave')
  leaveLiveSession(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
  ) {
    return this.groups.leaveLiveSession(request.auth.sub, groupPublicId);
  }

  @Post(':groupPublicId/live-session/end')
  endLiveSession(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
  ) {
    return this.groups.endLiveSession(request.auth.sub, groupPublicId);
  }

  @Get(':groupPublicId/live-session/signals')
  liveSignals(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
    @Query('after') after?: string,
  ) {
    return this.groups.listLiveSignals(request.auth.sub, groupPublicId, after);
  }

  @Post(':groupPublicId/live-session/signals')
  sendLiveSignal(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
    @Body() dto: LiveSessionSignalDto,
  ) {
    return this.groups.sendLiveSignal(request.auth.sub, groupPublicId, dto);
  }

  @Get(':groupPublicId/recitations')
  recitations(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
  ) {
    return this.groups.listRecitations(request.auth.sub, groupPublicId);
  }

  @Post(':groupPublicId/recitations')
  @UseInterceptors(
    FileInterceptor('audio', { limits: { fileSize: 15 * 1024 * 1024 } }),
  )
  submitRecitation(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
    @UploadedFile() audio: Express.Multer.File,
    @Body() dto: SubmitGroupRecitationDto,
  ) {
    return this.groups.submitRecitation(request.auth.sub, groupPublicId, audio, dto);
  }

  @Get(':groupPublicId/recitations/:recitationPublicId/audio')
  async recitationAudio(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
    @Param('recitationPublicId') recitationPublicId: string,
    @Res() response: Response,
  ) {
    const { file, buffer } = await this.groups.readRecitationAudio(
      request.auth.sub,
      groupPublicId,
      recitationPublicId,
    );
    response.setHeader('Content-Type', file.mimeType);
    response.setHeader('Content-Length', buffer.length);
    response.setHeader('Cache-Control', 'private, no-store');
    response.setHeader(
      'Content-Disposition',
      `inline; filename*=UTF-8''${encodeURIComponent(file.originalName)}`,
    );
    response.send(buffer);
  }

  @Patch(':groupPublicId/recitations/:recitationPublicId')
  reviewRecitation(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
    @Param('recitationPublicId') recitationPublicId: string,
    @Body() dto: ReviewGroupRecitationDto,
  ) {
    return this.groups.reviewRecitation(
      request.auth.sub,
      groupPublicId,
      recitationPublicId,
      dto,
    );
  }

  @Delete(':groupPublicId')
  async deleteCouncil(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
  ) {
    const result = await this.groups.deleteGroup(request.auth.sub, groupPublicId);
    await Promise.all(
      result.liveSessionPublicIds.map((sessionPublicId) =>
        this.sfu.closeRoom(sessionPublicId),
      ),
    );
    return { deleted: true, archived: true };
  }

  @Get(':groupPublicId')
  detail(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
  ) {
    return this.groups.groupDetail(request.auth.sub, groupPublicId);
  }

  @Patch(':groupPublicId/members/:memberPublicId')
  updateMemberRole(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
    @Param('memberPublicId') memberPublicId: string,
    @Body() dto: UpdateGroupMemberRoleDto,
  ) {
    return this.groups.updateMemberRole(
      request.auth.sub,
      groupPublicId,
      memberPublicId,
      dto,
    );
  }

  @Post(':groupPublicId/invitations/:memberPublicId')
  async invite(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
    @Param('memberPublicId') memberPublicId: string,
    @Body() dto: InviteMemberToGroupDto,
  ) {
    await this.rateLimits.assertGroupInvitationAllowed(request.auth.sub);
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
