import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import {
  AbuseReportStatus,
  ModerationResolutionAction,
  ReviewPriority,
} from '../../../generated/prisma/enums';

export class ReviewAbuseReportDto {
  @IsEnum(AbuseReportStatus)
  status!: AbuseReportStatus;

  @IsOptional()
  @IsEnum(ModerationResolutionAction)
  resolutionAction?: ModerationResolutionAction;

  @IsOptional()
  @IsEnum(ReviewPriority)
  priority?: ReviewPriority;

  @IsOptional()
  @IsString()
  @MaxLength(4000)
  moderatorNote?: string;
}
