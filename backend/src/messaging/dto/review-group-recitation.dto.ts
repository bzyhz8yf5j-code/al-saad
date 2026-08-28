import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

const REVIEW_STATUSES = ['APPROVED', 'NEEDS_RETRY'] as const;

export class ReviewGroupRecitationDto {
  @IsIn(REVIEW_STATUSES)
  status!: (typeof REVIEW_STATUSES)[number];

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  reviewNote?: string | null;
}
