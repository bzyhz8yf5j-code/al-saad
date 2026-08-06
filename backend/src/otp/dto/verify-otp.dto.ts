import { IsEmail, IsIn, IsString, Matches } from 'class-validator';
import { REQUESTABLE_OTP_TYPES, type RequestableOtpType } from './request-otp.dto';

export class VerifyOtpDto {
  @IsEmail()
  email!: string;

  @IsIn(REQUESTABLE_OTP_TYPES)
  type!: RequestableOtpType;

  @IsString()
  @Matches(/^\d{6}$/)
  code!: string;
}
