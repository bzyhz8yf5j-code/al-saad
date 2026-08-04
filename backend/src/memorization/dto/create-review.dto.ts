import { IsDateString, IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class CreateReviewScheduleDto {
  @IsOptional()
  @IsString()
  planId?: string;

  @IsInt()
  @Min(1)
  @Max(114)
  surahNumber!: number;

  @IsInt()
  @Min(1)
  fromAyah!: number;

  @IsInt()
  @Min(1)
  toAyah!: number;

  @IsDateString()
  scheduledDate!: string;

  @IsOptional()
  @IsIn(['LOW', 'NORMAL', 'HIGH', 'URGENT'])
  priority?: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  repetition?: number;

  @IsOptional()
  @IsString()
  notes?: string;
}
