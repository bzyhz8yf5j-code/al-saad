import { IsEnum, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { ModerationAppealStatus } from '../../../generated/prisma/enums';

export class ReviewModerationAppealDto {
  @IsEnum(ModerationAppealStatus)
  status!: ModerationAppealStatus;

  @IsOptional()
  @IsString()
  @MinLength(5)
  @MaxLength(4000)
  reviewerNote?: string;
}
