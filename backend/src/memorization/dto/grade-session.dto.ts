import { IsInt, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';

export class GradeMemorizationSessionDto {
  @IsNumber()
  @Min(0)
  @Max(100)
  accuracyScore!: number;

  @IsNumber()
  @Min(0)
  @Max(100)
  fluencyScore!: number;

  @IsNumber()
  @Min(0)
  @Max(100)
  tajweedScore!: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  mistakesCount?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  promptsCount?: number;

  @IsOptional()
  @IsString()
  teacherNotes?: string;
}
