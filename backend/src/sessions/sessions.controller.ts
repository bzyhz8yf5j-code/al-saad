import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import type { AuthenticatedRequest } from '../auth/jwt-auth.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RegisterDeviceDto } from './dto/register-device.dto';
import { SessionsService } from './sessions.service';

@UseGuards(JwtAuthGuard)
@Controller('security')
export class SessionsController {
  constructor(private readonly sessionsService: SessionsService) {}

  @Get('sessions')
  sessions(@Req() req: AuthenticatedRequest) { return this.sessionsService.sessions(req.auth.sub); }

  @Post('sessions/:id/revoke')
  revoke(@Req() req: AuthenticatedRequest, @Param('id') id: string) { return this.sessionsService.revokeSession(req.auth.sub, id); }

  @Post('sessions/revoke-others')
  revokeOthers(@Req() req: AuthenticatedRequest) { return this.sessionsService.revokeOtherSessions(req.auth.sub, req.auth.sid); }

  @Get('devices')
  devices(@Req() req: AuthenticatedRequest) { return this.sessionsService.devices(req.auth.sub); }

  @Post('devices')
  registerDevice(@Req() req: AuthenticatedRequest, @Body() dto: RegisterDeviceDto) { return this.sessionsService.registerDevice(req.auth.sub, dto); }

  @Post('devices/:id/revoke')
  revokeDevice(@Req() req: AuthenticatedRequest, @Param('id') id: string) { return this.sessionsService.revokeDevice(req.auth.sub, id); }
}
