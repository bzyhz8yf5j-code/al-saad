import {
  Body,
  Controller,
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

@UseGuards(JwtAuthGuard)
@Controller('groups/:groupPublicId/live-session/v2')
export class MajalisLiveV2Controller {
  constructor(private readonly live: MajalisLiveV2Service) {}

  @Get()
  state(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
  ) {
    return this.live.state(request.auth.sub, groupPublicId);
  }

  @Get('transport')
  transport(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
  ) {
    return this.live.transport(request.auth.sub, groupPublicId);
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
  leave(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
  ) {
    return this.live.leave(request.auth.sub, groupPublicId);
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

  @Patch('mic')
  mic(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
    @Body() dto: MajalisLiveMicDto,
  ) {
    return this.live.setSelfMic(request.auth.sub, groupPublicId, dto);
  }

  @Patch('participants/:memberPublicId/role')
  role(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
    @Param('memberPublicId') memberPublicId: string,
    @Body() dto: MajalisLiveRoleDto,
  ) {
    return this.live.setRole(
      request.auth.sub,
      groupPublicId,
      memberPublicId,
      dto,
    );
  }

  @Post('participants/:memberPublicId/mute')
  mute(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
    @Param('memberPublicId') memberPublicId: string,
  ) {
    return this.live.forceMute(
      request.auth.sub,
      groupPublicId,
      memberPublicId,
    );
  }

  @Post('participants/:memberPublicId/kick')
  kick(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
    @Param('memberPublicId') memberPublicId: string,
    @Body() dto: MajalisLiveReasonDto,
  ) {
    return this.live.kick(
      request.auth.sub,
      groupPublicId,
      memberPublicId,
      dto,
    );
  }

  @Post('participants/:memberPublicId/ban')
  ban(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
    @Param('memberPublicId') memberPublicId: string,
    @Body() dto: MajalisLiveReasonDto,
  ) {
    return this.live.ban(
      request.auth.sub,
      groupPublicId,
      memberPublicId,
      dto,
    );
  }

  @Post('transfer-host/:memberPublicId')
  transferHost(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
    @Param('memberPublicId') memberPublicId: string,
  ) {
    return this.live.transferHost(
      request.auth.sub,
      groupPublicId,
      memberPublicId,
    );
  }

  @Post('archive')
  archive(
    @Req() request: AuthenticatedRequest,
    @Param('groupPublicId') groupPublicId: string,
    @Body() dto: MajalisLiveReasonDto,
  ) {
    return this.live.archive(request.auth.sub, groupPublicId, dto);
  }
}
