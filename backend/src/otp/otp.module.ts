import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { MessagingModule } from '../messaging/messaging.module';
import { SecurityModule } from '../security/security.module';
import { OtpController } from './otp.controller';
import { OtpService } from './otp.service';
import { PasswordRecoveryService } from './password-recovery.service';

@Module({
  imports: [MessagingModule, AuditModule, SecurityModule],
  controllers: [OtpController],
  providers: [OtpService, PasswordRecoveryService],
  exports: [OtpService, PasswordRecoveryService],
})
export class OtpModule {}
