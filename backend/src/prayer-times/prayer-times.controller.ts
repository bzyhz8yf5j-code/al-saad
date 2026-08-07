import { Body, Controller, Get, Patch, Query, Req, UseGuards } from '@nestjs/common';
import type { AuthenticatedRequest } from '../auth/jwt-auth.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PrayerScheduleQueryDto } from './dto/prayer-schedule-query.dto';
import { UpdatePrayerSettingsDto } from './dto/update-prayer-settings.dto';
import { PrayerTimesService } from './prayer-times.service';

@UseGuards(JwtAuthGuard)
@Controller('prayer-times')
export class PrayerTimesController {
  constructor(private readonly prayerTimes: PrayerTimesService) {}

  @Get('cities')
  cities() {
    return this.prayerTimes.cities();
  }

  @Get('settings')
  settings(@Req() request: AuthenticatedRequest) {
    return this.prayerTimes.settings(request.auth.sub);
  }

  @Patch('settings')
  updateSettings(
    @Req() request: AuthenticatedRequest,
    @Body() dto: UpdatePrayerSettingsDto,
  ) {
    return this.prayerTimes.updateSettings(request.auth.sub, dto);
  }

  @Get('schedule')
  schedule(
    @Req() request: AuthenticatedRequest,
    @Query() query: PrayerScheduleQueryDto,
  ) {
    return this.prayerTimes.schedule(request.auth.sub, query);
  }
}
