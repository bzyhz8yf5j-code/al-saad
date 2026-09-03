import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { RbacModule } from '../rbac/rbac.module';
import { SecurityModule } from '../security/security.module';
import { SaadSeedAdminController } from './saad-seed-admin.controller';
import { SaadSeedController } from './saad-seed.controller';
import { SaadSeedService } from './saad-seed.service';
import { SupportAdminController } from './support-admin.controller';
import { SupportController } from './support.controller';

@Module({
  imports: [SecurityModule, AuditModule, RbacModule],
  controllers: [
    SaadSeedController,
    SaadSeedAdminController,
    SupportController,
    SupportAdminController,
  ],
  providers: [SaadSeedService],
  exports: [SaadSeedService],
})
export class SaadSeedModule {}
