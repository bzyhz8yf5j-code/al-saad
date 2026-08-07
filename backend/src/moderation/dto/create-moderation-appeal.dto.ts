import { IsString, MaxLength, MinLength } from 'class-validator';

export class CreateModerationAppealDto {
  @IsString()
  @MinLength(10)
  @MaxLength(2000)
  reason!: string;
}
