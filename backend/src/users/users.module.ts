import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { MediaModule } from '../media/media.module';
import { SecurityModule } from '../security/security.module';
import { MemberInteractionsController } from './member-interactions.controller';
import { MemberInteractionsService } from './member-interactions.service';
import { MembersController } from './members.controller';
import { UserBlocksController } from './user-blocks.controller';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  imports: [SecurityModule, AuditModule, MediaModule],
  controllers: [
    MemberInteractionsController,
    UsersController,
    UserBlocksController,
    MembersController,
  ],
  providers: [UsersService, MemberInteractionsService],
  exports: [UsersService, MemberInteractionsService],
})
export class UsersModule {}
