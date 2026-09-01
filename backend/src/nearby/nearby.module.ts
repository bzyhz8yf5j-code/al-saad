import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { SecurityModule } from '../security/security.module';
import { NearbyMosquesController } from './nearby-mosques.controller';
import { NearbyMosquesService } from './nearby-mosques.service';

@Module({
  imports: [SecurityModule, AuditModule],
  controllers: [NearbyMosquesController],
  providers: [NearbyMosquesService],
  exports: [NearbyMosquesService],
})
export class NearbyModule {}
