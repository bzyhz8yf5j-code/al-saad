import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { PrismaModule } from '../prisma/prisma.module';
import { NearbyMosquesController } from './nearby-mosques.controller';
import { NearbyMosquesService } from './nearby-mosques.service';

@Module({
  imports: [PrismaModule, AuditModule],
  controllers: [NearbyMosquesController],
  providers: [NearbyMosquesService],
  exports: [NearbyMosquesService],
})
export class NearbyModule {}
