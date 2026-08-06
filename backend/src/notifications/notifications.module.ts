import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { MessagingModule } from '../messaging/messaging.module';
import { SecurityModule } from '../security/security.module';
import { NotificationDeliveryService } from './notification-delivery.service';
import { NotificationWorkerController } from './notification-worker.controller';
import { NotificationWorkerGuard } from './notification-worker.guard';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';

@Module({
  imports: [SecurityModule, AuditModule, MessagingModule],
  controllers: [NotificationsController, NotificationWorkerController],
  providers: [
    NotificationsService,
    NotificationDeliveryService,
    NotificationWorkerGuard,
  ],
  exports: [NotificationsService, NotificationDeliveryService],
})
export class NotificationsModule {}
