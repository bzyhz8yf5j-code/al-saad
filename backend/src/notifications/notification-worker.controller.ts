import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { EnqueueNotificationDto } from './dto/enqueue-notification.dto';
import { ProcessNotificationDeliveriesDto } from './dto/process-notification-deliveries.dto';
import { NotificationDeliveryService } from './notification-delivery.service';
import { NotificationWorkerGuard } from './notification-worker.guard';

@UseGuards(NotificationWorkerGuard)
@Controller('internal/notifications')
export class NotificationWorkerController {
  constructor(private readonly delivery: NotificationDeliveryService) {}

  @Post('enqueue')
  enqueue(@Body() dto: EnqueueNotificationDto) {
    return this.delivery.enqueue(dto);
  }

  @Post('process')
  process(@Body() dto: ProcessNotificationDeliveriesDto) {
    return this.delivery.processPending(dto.limit);
  }

  @Get(':id/deliveries')
  deliveries(@Param('id') id: string) {
    return this.delivery.deliveries(id);
  }
}
