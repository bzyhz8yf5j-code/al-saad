import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { PrismaModule } from '../prisma/prisma.module';
import { SecurityModule } from '../security/security.module';
import { DuaBoxController } from './dua-box.controller';
import { DuaBoxService } from './dua-box.service';

@Module({
  imports: [PrismaModule, SecurityModule, AuditModule],
  controllers: [DuaBoxController],
  providers: [DuaBoxService],
  exports: [DuaBoxService],
})
export class DuaBoxModule {}
