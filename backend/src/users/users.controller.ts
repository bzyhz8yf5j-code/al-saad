import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { AuthenticatedRequest } from '../auth/jwt-auth.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AccountDeletionService } from './account-deletion.service';
import { DeleteAccountDto } from './dto/delete-account.dto';
import { UpdateAccountPreferencesDto } from './dto/update-account-preferences.dto';
import { UpdatePrivacyDto } from './dto/update-privacy.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UsersService } from './users.service';

@UseGuards(JwtAuthGuard)
@Controller('users')
export class UsersController {
  constructor(
    private readonly users: UsersService,
    private readonly accountDeletion: AccountDeletionService,
  ) {}

  @Get('me')
  me(@Req() request: AuthenticatedRequest) {
    return this.users.findPublicById(request.auth.sub);
  }

  @Delete('me')
  deleteMe(
    @Req() request: AuthenticatedRequest,
    @Body() dto: DeleteAccountDto,
  ) {
    return this.accountDeletion.deleteOwnAccount(request.auth.sub, dto);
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

  @Post('me/avatar')
  @UseInterceptors(
    FileInterceptor('avatar', { limits: { fileSize: 5 * 1024 * 1024 } }),
  )
  replaceAvatar(
    @Req() request: AuthenticatedRequest,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.users.replaceAvatar(request.auth.sub, file);
  }

  @Delete('me/avatar')
  removeAvatar(@Req() request: AuthenticatedRequest) {
    return this.users.removeAvatar(request.auth.sub);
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
