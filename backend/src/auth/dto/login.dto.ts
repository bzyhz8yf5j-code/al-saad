import { IsEmail, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  identifier?: string;

  // Transitional compatibility for already-deployed Web/iPhone clients.
  // New clients send `identifier`; old clients may continue to send `email`
  // until the rollout is complete.
  @IsOptional()
  @IsEmail()
  @MaxLength(255)
  email?: string;

  @IsString()
  @MinLength(1)
  @MaxLength(128)
  password!: string;
}
