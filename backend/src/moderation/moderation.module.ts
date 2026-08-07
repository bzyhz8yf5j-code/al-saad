import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { RbacModule } from '../rbac/rbac.module';
import { SecurityModule } from '../security/security.module';
import { InteractionRateLimitService } from './interaction-rate-limit.service';
import { MemberModerationService } from './member-moderation.service';
import { ModerationAdminController } from './moderation-admin.controller';
import { ModerationController } from './moderation.controller';
import { ModerationService } from './moderation.service';
import { ModerationWorkflowService } from './moderation-workflow.service';

@Module({
  imports: [SecurityModule, RbacModule, AuditModule],
  controllers: [ModerationController, ModerationAdminController],
  providers: [
    ModerationService,
    ModerationWorkflowService,
    MemberModerationService,
    InteractionRateLimitService,
  ],
  exports: [
    ModerationService,
    ModerationWorkflowService,
    MemberModerationService,
    InteractionRateLimitService,
  ],
})
export class ModerationModule {}
