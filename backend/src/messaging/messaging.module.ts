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
import { MajalisLiveV2Controller } from './majalis-live-v2.controller';
import { MajalisLiveV2Service } from './majalis-live-v2.service';
import { MajalisSfuService } from './majalis-sfu.service';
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
    MajalisLiveV2Controller,
  ],
  providers: [
    EmailService,
    SmsService,
    PushService,
    ConversationsService,
    GroupsService,
    MajalisSfuService,
    MajalisLiveV2Service,
  ],
  exports: [
    EmailService,
    SmsService,
    PushService,
    ConversationsService,
    GroupsService,
    MajalisSfuService,
    MajalisLiveV2Service,
  ],
})
export class MessagingModule {}
