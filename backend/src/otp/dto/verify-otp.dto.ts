import { IsEmail, IsIn, IsString, Matches } from 'class-validator';

export class VerifyOtpDto {
  @IsEmail() email!: string;
  @IsIn(['EMAIL_VERIFICATION', 'PASSWORD_RESET', 'LOGIN_CHALLENGE'])
  type!: 'EMAIL_VERIFICATION' | 'PASSWORD_RESET' | 'LOGIN_CHALLENGE';
  @IsString() @Matches(/^\d{6}$/) code!: string;
}
