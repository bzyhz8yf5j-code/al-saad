import { IsEmail, IsIn } from 'class-validator';

export class RequestOtpDto {
  @IsEmail() email!: string;
  @IsIn(['EMAIL_VERIFICATION', 'PASSWORD_RESET', 'LOGIN_CHALLENGE'])
  type!: 'EMAIL_VERIFICATION' | 'PASSWORD_RESET' | 'LOGIN_CHALLENGE';
}
