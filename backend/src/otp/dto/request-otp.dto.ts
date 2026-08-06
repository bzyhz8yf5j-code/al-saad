import { IsEmail, IsIn } from 'class-validator';
import { SecurityTokenType } from '../../../generated/prisma/enums';

export const REQUESTABLE_OTP_TYPES = [
  SecurityTokenType.EMAIL_VERIFICATION,
  SecurityTokenType.PASSWORD_RESET,
  SecurityTokenType.LOGIN_CHALLENGE,
] as const;

export type RequestableOtpType = (typeof REQUESTABLE_OTP_TYPES)[number];

export class RequestOtpDto {
  @IsEmail()
  email!: string;

  @IsIn(REQUESTABLE_OTP_TYPES)
  type!: RequestableOtpType;
}
