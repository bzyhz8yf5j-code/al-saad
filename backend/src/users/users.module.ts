import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { MediaModule } from '../media/media.module';
import { SecurityModule } from '../security/security.module';
import { MembersController } from './members.controller';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  imports: [SecurityModule, AuditModule, MediaModule],
  controllers: [UsersController, MembersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
