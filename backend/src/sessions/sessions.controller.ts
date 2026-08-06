import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../auth/jwt-auth.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RegisterDeviceDto } from './dto/register-device.dto';
import { UpdateDeviceTrustDto } from './dto/update-device-trust.dto';
import { SessionsService } from './sessions.service';

@UseGuards(JwtAuthGuard)
@Controller('security')
export class SessionsController {
  constructor(private readonly sessionsService: SessionsService) {}

  @Get('overview')
  overview(@Req() req: AuthenticatedRequest) {
    return this.sessionsService.overview(req.auth.sub);
  }

  @Get('sessions')
  sessions(@Req() req: AuthenticatedRequest) {
    return this.sessionsService.sessions(req.auth.sub, req.auth.sid);
  }

  @Post('sessions/:id/revoke')
  revoke(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    return this.sessionsService.revokeSession(req.auth.sub, id);
  }

  @Post('sessions/revoke-others')
  revokeOthers(@Req() req: AuthenticatedRequest) {
    return this.sessionsService.revokeOtherSessions(req.auth.sub, req.auth.sid);
  }

  @Get('devices')
  devices(@Req() req: AuthenticatedRequest) {
    return this.sessionsService.devices(req.auth.sub, req.auth.sid);
  }

  @Post('devices')
  registerDevice(
    @Req() req: AuthenticatedRequest,
    @Body() dto: RegisterDeviceDto,
  ) {
    return this.sessionsService.registerDevice(
      req.auth.sub,
      req.auth.sid,
      dto,
    );
  }

  @Patch('devices/:id/trust')
  updateTrust(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: UpdateDeviceTrustDto,
  ) {
    return this.sessionsService.updateDeviceTrust(
      req.auth.sub,
      id,
      dto.isTrusted,
    );
  }

  @Post('devices/:id/revoke')
  revokeDevice(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    return this.sessionsService.revokeDevice(req.auth.sub, id);
  }
}
