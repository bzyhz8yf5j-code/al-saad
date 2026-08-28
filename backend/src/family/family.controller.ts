import {
  BadRequestException,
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
import { CreateFamilyDto } from './dto/create-family.dto';
import { CreateFamilyWirdDto } from './dto/create-family-wird.dto';
import { UpdateFamilyReminderDto } from './dto/update-family-reminder.dto';
import { FamilyService } from './family.service';

@UseGuards(JwtAuthGuard)
@Controller('families')
export class FamilyController {
  constructor(private readonly families: FamilyService) {}

  @Post()
  create(@Req() request: AuthenticatedRequest, @Body() dto: CreateFamilyDto) {
    return this.families.create(request.auth.sub, dto);
  }

  @Get()
  list(@Req() request: AuthenticatedRequest) {
    return this.families.list(request.auth.sub);
  }

  @Get('invitations')
  invitations(@Req() request: AuthenticatedRequest) {
    return this.families.invitations(request.auth.sub);
  }

  @Post('invitations/:invitationPublicId/:action')
  respond(
    @Req() request: AuthenticatedRequest,
    @Param('invitationPublicId') invitationPublicId: string,
    @Param('action') action: string,
  ) {
    if (action !== 'accept' && action !== 'decline') {
      throw new BadRequestException('Unsupported family invitation action');
    }
    return this.families.respond(request.auth.sub, invitationPublicId, action);
  }

  @Get(':familyPublicId')
  detail(
    @Req() request: AuthenticatedRequest,
    @Param('familyPublicId') familyPublicId: string,
  ) {
    return this.families.detail(request.auth.sub, familyPublicId);
  }

  @Post(':familyPublicId/invitations/:memberPublicId')
  invite(
    @Req() request: AuthenticatedRequest,
    @Param('familyPublicId') familyPublicId: string,
    @Param('memberPublicId') memberPublicId: string,
  ) {
    return this.families.invite(request.auth.sub, familyPublicId, memberPublicId);
  }

  @Patch(':familyPublicId/wird/today')
  setTodayWird(
    @Req() request: AuthenticatedRequest,
    @Param('familyPublicId') familyPublicId: string,
    @Body() dto: CreateFamilyWirdDto,
  ) {
    return this.families.setTodayWird(request.auth.sub, familyPublicId, dto);
  }

  @Post(':familyPublicId/wird/:wirdPublicId/complete')
  completeWird(
    @Req() request: AuthenticatedRequest,
    @Param('familyPublicId') familyPublicId: string,
    @Param('wirdPublicId') wirdPublicId: string,
  ) {
    return this.families.completeWird(request.auth.sub, familyPublicId, wirdPublicId);
  }

  @Patch(':familyPublicId/reminder')
  updateReminder(
    @Req() request: AuthenticatedRequest,
    @Param('familyPublicId') familyPublicId: string,
    @Body() dto: UpdateFamilyReminderDto,
  ) {
    return this.families.updateReminder(request.auth.sub, familyPublicId, dto);
  }
}
