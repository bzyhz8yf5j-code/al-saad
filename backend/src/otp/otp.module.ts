import { Module } from '@nestjs/common';
import { MessagingModule } from '../messaging/messaging.module';
import { OtpController } from './otp.controller';
import { OtpService } from './otp.service';

@Module({ imports: [MessagingModule], controllers: [OtpController], providers: [OtpService] })
export class OtpModule {}
