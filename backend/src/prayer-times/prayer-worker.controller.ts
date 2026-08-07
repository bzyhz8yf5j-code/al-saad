import { Controller, HttpCode, HttpStatus, Post, Query, UseGuards } from '@nestjs/common';
import { PrayerTimesService } from './prayer-times.service';
import { PrayerWorkerGuard } from './prayer-worker.guard';

@UseGuards(PrayerWorkerGuard)
@Controller('prayer-times/worker')
export class PrayerWorkerController {
  constructor(private readonly prayerTimes: PrayerTimesService) {}

  @Post('dispatch')
  @HttpCode(HttpStatus.OK)
  dispatch(@Query('limit') rawLimit?: string) {
    const parsed = rawLimit ? Number.parseInt(rawLimit, 10) : 50;
    return this.prayerTimes.dispatchDue(Number.isFinite(parsed) ? parsed : 50);
  }
}
