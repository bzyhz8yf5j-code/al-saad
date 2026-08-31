import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  identifier?: string;

  // Transitional compatibility for already-deployed Web/iPhone clients.
  // The legacy field accepts the same identifier shape so an older iPhone
  // build can still sign in with a username during the rolling rollout.
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  email?: string;

  @IsString()
  @MinLength(1)
  @MaxLength(128)
  password!: string;
}
