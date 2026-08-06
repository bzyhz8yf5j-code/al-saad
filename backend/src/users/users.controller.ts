import { Body, Controller, Get, Patch, Req, UseGuards } from '@nestjs/common';
import type { AuthenticatedRequest } from '../auth/jwt-auth.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UpdateAccountPreferencesDto } from './dto/update-account-preferences.dto';
import { UpdatePrivacyDto } from './dto/update-privacy.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UsersService } from './users.service';

@UseGuards(JwtAuthGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get('me')
  me(@Req() request: AuthenticatedRequest) {
    return this.users.findPublicById(request.auth.sub);
  }

  @Get('me/profile')
  profile(@Req() request: AuthenticatedRequest) {
    return this.users.findPublicById(request.auth.sub);
  }

  @Patch('me/profile')
  updateProfile(
    @Req() request: AuthenticatedRequest,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.users.updateProfile(request.auth.sub, dto);
  }

  @Get('me/privacy')
  privacy(@Req() request: AuthenticatedRequest) {
    return this.users.privacy(request.auth.sub);
  }

  @Patch('me/privacy')
  updatePrivacy(
    @Req() request: AuthenticatedRequest,
    @Body() dto: UpdatePrivacyDto,
  ) {
    return this.users.updatePrivacy(request.auth.sub, dto);
  }

  @Get('me/preferences')
  preferences(@Req() request: AuthenticatedRequest) {
    return this.users.preferences(request.auth.sub);
  }

  @Patch('me/preferences')
  updatePreferences(
    @Req() request: AuthenticatedRequest,
    @Body() dto: UpdateAccountPreferencesDto,
  ) {
    return this.users.updatePreferences(request.auth.sub, dto);
  }
}
