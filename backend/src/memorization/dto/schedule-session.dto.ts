import { IsDateString, IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class ScheduleMemorizationSessionDto {
  @IsOptional()
  @IsString()
  planId?: string;

  @IsOptional()
  @IsString()
  teacherId?: string;

  @IsIn(['NEW_MEMORIZATION', 'REVISION', 'RECITATION', 'EXAM'])
  sessionType!: 'NEW_MEMORIZATION' | 'REVISION' | 'RECITATION' | 'EXAM';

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

  @IsOptional()
  @IsDateString()
  scheduledAt?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(360)
  durationMinutes?: number;

  @IsOptional()
  @IsString()
  studentNotes?: string;
}
