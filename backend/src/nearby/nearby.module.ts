import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { RbacModule } from '../rbac/rbac.module';
import { SecurityModule } from '../security/security.module';
import { NearbyMosquesController } from './nearby-mosques.controller';
import { NearbyMosquesService } from './nearby-mosques.service';
import { OsmMosqueDirectoryService } from './osm-mosque-directory.service';

@Module({
  imports: [SecurityModule, RbacModule, AuditModule],
  controllers: [NearbyMosquesController],
  providers: [NearbyMosquesService, OsmMosqueDirectoryService],
  exports: [NearbyMosquesService],
})
export class NearbyModule {}
