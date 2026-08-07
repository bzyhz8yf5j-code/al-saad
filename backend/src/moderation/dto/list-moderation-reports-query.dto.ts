import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';
import {
  AbuseReportStatus,
  AbuseReportTargetType,
  ReviewPriority,
} from '../../../generated/prisma/enums';

export class ListModerationReportsQueryDto {
  @IsOptional()
  @IsEnum(AbuseReportStatus)
  status?: AbuseReportStatus;

  @IsOptional()
  @IsEnum(AbuseReportTargetType)
  targetType?: AbuseReportTargetType;

  @IsOptional()
  @IsEnum(ReviewPriority)
  priority?: ReviewPriority;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 20;
}
