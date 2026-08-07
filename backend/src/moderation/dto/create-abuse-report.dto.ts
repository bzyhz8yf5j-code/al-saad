import { IsEnum, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { AbuseReportReason } from '../../../generated/prisma/enums';

export class CreateAbuseReportDto {
  @IsEnum(AbuseReportReason)
  reason!: AbuseReportReason;

  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(2000)
  details?: string;
}
