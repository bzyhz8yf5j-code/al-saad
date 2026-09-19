import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../auth/jwt-auth.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { LiveSessionSignalDto } from './dto/live-session-signal.dto';
import {
  MajalisLiveMicDto,
  MajalisLiveReasonDto,
  MajalisLiveRoleDto,
} from './dto/majalis-live-v2.dto';
import { MajalisLiveV2Service } from './majalis-live-v2.service';
import { MajalisSfuService } from './majalis-sfu.service';

const SFU_SPEAKING_ROLES = new Set([
  'SPEAKER',
  'MODERATOR',
  'HOST',
  'SAAD_ADMIN',
]);

@UseGuards(JwtAuthGuard)
@Controller('groups/:groupPublicId/live-session/v2')
export class MajalisLiveV2Controller {
  constructor(
    private readonly live: MajalisLiveV2Service,
    private readonly sfu: MajalisSfuService,
  ) {}

  @Get()
  state(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
  ) {
    return this.live.state(request.auth.sub, groupPublicId);
  }

  @Get('transport')
  async transport(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
  ) {
    const base = await this.live.transport(request.auth.sub, groupPublicId);
    const sfu = this.sfu.status();
    return {
      ...base,
      mode: sfu.active ? ('SFU' as const) : ('MESH' as const),
      targetMode: sfu.requested ? ('SFU' as const) : ('MESH' as const),
      sfu: {
        provider: sfu.provider,
        prepared: sfu.configured,
        active: sfu.active,
        endpoint: sfu.endpoint,
      },
    };
  }

  @Post('sfu-credentials')
  async sfuCredentials(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
  ) {
    const state = await this.live.state(request.auth.sub, groupPublicId);
    if (!state?.joined || !state.selfMemberPublicId) {
      throw new ForbiddenException('Join the live session first');
    }
    const self = state.participants.find(
      (participant) =>
        participant.publicId === state.selfMemberPublicId,
    );
    if (!self) {
      throw new ForbiddenException('Join the live session first');
    }

    return this.sfu.credentials({
      sessionPublicId: state.publicId,
      memberPublicId: state.selfMemberPublicId,
      canPublish:
        SFU_SPEAKING_ROLES.has(self.role) &&
        self.micState === 'UNMUTED',
    });
  }

  @Get('signals')
  signals(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
    @Query('after') after?: string,
  ) {
    return this.live.listSignals(request.auth.sub, groupPublicId, after);
  }

  @Post('signals')
  sendSignal(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
    @Body() dto: LiveSessionSignalDto,
  ) {
    return this.live.sendSignal(request.auth.sub, groupPublicId, dto);
  }

  @Post('start')
  start(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
  ) {
    return this.live.start(request.auth.sub, groupPublicId);
  }

  @Post('join')
  join(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
  ) {
    return this.live.join(request.auth.sub, groupPublicId);
  }

  @Post('leave')
  async leave(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
  ) {
    const state = await this.live.state(request.auth.sub, groupPublicId);
    const result = await this.live.leave(request.auth.sub, groupPublicId);
    if (state?.joined && state.selfMemberPublicId) {
      await this.sfu.removeParticipant(
        state.publicId,
        state.selfMemberPublicId,
      );
    }
    return result;
  }

  @Post('raise-hand')
  raiseHand(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
  ) {
    return this.live.raiseHand(request.auth.sub, groupPublicId);
  }

  @Post('lower-hand')
  lowerHand(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
  ) {
    return this.live.lowerHand(request.auth.sub, groupPublicId);
  }

  @Post('participants/:memberPublicId/dismiss-hand')
  dismissHand(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
    @Param('memberPublicId') memberPublicId: string,
  ) {
    return this.live.dismissHand(
      request.auth.sub,
      groupPublicId,
      memberPublicId,
    );
  }

  @Patch('mic')
  async mic(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
    @Body() dto: MajalisLiveMicDto,
  ) {
    if (!dto.enabled) {
      const result = await this.live.setSelfMic(
        request.auth.sub,
        groupPublicId,
        dto,
      );
      const state = await this.live.state(request.auth.sub, groupPublicId);
      if (state?.joined && state.selfMemberPublicId) {
        await this.sfu.setPublishPermission(
          state.publicId,
          state.selfMemberPublicId,
          false,
        );
      }
      return result;
    }

    const result = await this.live.setSelfMic(
      request.auth.sub,
      groupPublicId,
      dto,
    );
    const state = await this.live.state(request.auth.sub, groupPublicId);
    if (!state?.joined || !state.selfMemberPublicId) return result;

    try {
      await this.sfu.setPublishPermission(
        state.publicId,
        state.selfMemberPublicId,
        true,
      );
      return result;
    } catch (error) {
      await this.live.setSelfMic(request.auth.sub, groupPublicId, {
        enabled: false,
      });
      throw error;
    }
  }

  @Patch('participants/:memberPublicId/role')
  async role(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
    @Param('memberPublicId') memberPublicId: string,
    @Body() dto: MajalisLiveRoleDto,
  ) {
    const result = await this.live.setRole(
      request.auth.sub,
      groupPublicId,
      memberPublicId,
      dto,
    );
    const state = await this.live.state(request.auth.sub, groupPublicId);
    if (state) {
      await this.sfu.setPublishPermission(
        state.publicId,
        memberPublicId,
        false,
      );
    }
    return result;
  }

  @Post('participants/:memberPublicId/mute')
  async mute(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
    @Param('memberPublicId') memberPublicId: string,
  ) {
    const result = await this.live.forceMute(
      request.auth.sub,
      groupPublicId,
      memberPublicId,
    );
    const state = await this.live.state(request.auth.sub, groupPublicId);
    if (state) {
      await this.sfu.setPublishPermission(
        state.publicId,
        memberPublicId,
        false,
      );
    }
    return result;
  }

  @Post('participants/:memberPublicId/unmute')
  async unmute(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
    @Param('memberPublicId') memberPublicId: string,
  ) {
    const result = await this.live.releaseMute(
      request.auth.sub,
      groupPublicId,
      memberPublicId,
    );
    const state = await this.live.state(request.auth.sub, groupPublicId);
    if (state) {
      await this.sfu.setPublishPermission(
        state.publicId,
        memberPublicId,
        false,
      );
    }
    return result;
  }

  @Post('participants/:memberPublicId/kick')
  async kick(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
    @Param('memberPublicId') memberPublicId: string,
    @Body() dto: MajalisLiveReasonDto,
  ) {
    const result = await this.live.kick(
      request.auth.sub,
      groupPublicId,
      memberPublicId,
      dto,
    );
    const state = await this.live.state(request.auth.sub, groupPublicId);
    if (state) {
      await this.sfu.removeParticipant(state.publicId, memberPublicId);
    }
    return result;
  }

  @Post('participants/:memberPublicId/ban')
  async ban(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
    @Param('memberPublicId') memberPublicId: string,
    @Body() dto: MajalisLiveReasonDto,
  ) {
    const result = await this.live.ban(
      request.auth.sub,
      groupPublicId,
      memberPublicId,
      dto,
    );
    const state = await this.live.state(request.auth.sub, groupPublicId);
    if (state) {
      await this.sfu.removeParticipant(state.publicId, memberPublicId);
    }
    return result;
  }

  @Post('transfer-host/:memberPublicId')
  async transferHost(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
    @Param('memberPublicId') memberPublicId: string,
  ) {
    const before = await this.live.state(request.auth.sub, groupPublicId);
    const result = await this.live.transferHost(
      request.auth.sub,
      groupPublicId,
      memberPublicId,
    );
    const after = await this.live.state(request.auth.sub, groupPublicId);
    const sessionPublicId = after?.publicId ?? before?.publicId;
    if (sessionPublicId) {
      if (before?.hostMemberPublicId) {
        await this.sfu.setPublishPermission(
          sessionPublicId,
          before.hostMemberPublicId,
          false,
        );
      }
      await this.sfu.setPublishPermission(
        sessionPublicId,
        memberPublicId,
        false,
      );
    }
    return result;
  }

  @Post('archive')
  async archive(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
    @Body() dto: MajalisLiveReasonDto,
  ) {
    const state = await this.live.state(request.auth.sub, groupPublicId);
    const result = await this.live.archive(
      request.auth.sub,
      groupPublicId,
      dto,
    );
    if (state) await this.sfu.closeRoom(state.publicId);
    return result;
  }
}
