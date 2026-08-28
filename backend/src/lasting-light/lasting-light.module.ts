import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { PrismaModule } from '../prisma/prisma.module';
import { LastingLightController } from './lasting-light.controller';
import { LastingLightService } from './lasting-light.service';

@Module({
  imports: [PrismaModule, AuditModule],
  controllers: [LastingLightController],
  providers: [LastingLightService],
  exports: [LastingLightService],
})
export class LastingLightModule {}
