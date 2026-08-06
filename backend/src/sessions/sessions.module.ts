import { Module } from '@nestjs/common';
import { SecurityModule } from '../security/security.module';
import { SessionsController } from './sessions.controller';
import { SessionsService } from './sessions.service';

@Module({
  imports: [SecurityModule],
  controllers: [SessionsController],
  providers: [SessionsService],
})
export class SessionsModule {}
