import { IsString, Matches, MinLength } from 'class-validator';

export class CompleteTwoFactorLoginDto {
  @IsString()
  @MinLength(32)
  challengeToken!: string;

  @IsString()
  @Matches(/^(\d{6}|[A-Z0-9]{4}-[A-Z0-9]{4})$/i)
  code!: string;
}
