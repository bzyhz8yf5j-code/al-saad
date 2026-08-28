import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { MediaModule } from '../media/media.module';
import { PrismaModule } from '../prisma/prisma.module';
import { LastingLightController } from './lasting-light.controller';
import { LastingLightPhotoService } from './lasting-light-photo.service';
import { LastingLightService } from './lasting-light.service';

@Module({
  imports: [PrismaModule, AuditModule, MediaModule],
  controllers: [LastingLightController],
  providers: [LastingLightService, LastingLightPhotoService],
  exports: [LastingLightService],
})
export class LastingLightModule {}
