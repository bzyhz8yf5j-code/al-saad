import { IsDateString, IsInt, IsOptional, IsString, Max, Min, MinLength } from 'class-validator';

export class CreateMemorizationPlanDto {
  @IsString()
  @MinLength(2)
  title!: string;

  @IsInt()
  @Min(1)
  @Max(114)
  startSurah!: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  startAyah?: number;

  @IsInt()
  @Min(1)
  @Max(114)
  endSurah!: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  endAyah?: number;

  @IsInt()
  @Min(1)
  @Max(120)
  targetMonths!: number;

  @IsOptional()
  @IsDateString()
  targetEndDate?: string;
}
