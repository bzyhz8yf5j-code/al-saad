import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { MediaModule } from '../media/media.module';
import { ModerationModule } from '../moderation/moderation.module';
import { SecurityModule } from '../security/security.module';
import { UsersModule } from '../users/users.module';
import { ConversationsController } from './conversations.controller';
import { ConversationsService } from './conversations.service';
import { EmailService } from './email.service';
import { GroupInvitationsController } from './group-invitations.controller';
import { GroupsController } from './groups.controller';
import { GroupsService } from './groups.service';
import { PushService } from './push.service';
import { SmsService } from './sms.service';

@Module({
  imports: [
    SecurityModule,
    AuditModule,
    UsersModule,
    ModerationModule,
    MediaModule,
  ],
  controllers: [
    ConversationsController,
    GroupsController,
    GroupInvitationsController,
  ],
  providers: [
    EmailService,
    SmsService,
    PushService,
    ConversationsService,
    GroupsService,
  ],
  exports: [
    EmailService,
    SmsService,
    PushService,
    ConversationsService,
    GroupsService,
  ],
})
export class MessagingModule {}
