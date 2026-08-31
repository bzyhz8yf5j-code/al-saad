import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { SecurityModule } from '../security/security.module';
import { MemberStatusController } from './member-status.controller';
import { MemberStatusService } from './member-status.service';

@Module({
  imports: [SecurityModule, AuditModule],
  controllers: [MemberStatusController],
  providers: [MemberStatusService],
})
export class MemberStatusModule {}
