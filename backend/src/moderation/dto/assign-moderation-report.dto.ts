import { IsString, MaxLength, MinLength } from 'class-validator';

export class AssignModerationReportDto {
  @IsString()
  @MinLength(5)
  @MaxLength(20)
  reviewerPublicId!: string;
}
