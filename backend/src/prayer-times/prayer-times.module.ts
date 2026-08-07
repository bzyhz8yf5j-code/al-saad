import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { SecurityModule } from '../security/security.module';
import { PrayerTimesController } from './prayer-times.controller';
import { PrayerTimesService } from './prayer-times.service';
import { PrayerWorkerController } from './prayer-worker.controller';
import { PrayerWorkerGuard } from './prayer-worker.guard';

@Module({
  imports: [SecurityModule, AuditModule, NotificationsModule],
  controllers: [PrayerTimesController, PrayerWorkerController],
  providers: [PrayerTimesService, PrayerWorkerGuard],
  exports: [PrayerTimesService],
})
export class PrayerTimesModule {}
