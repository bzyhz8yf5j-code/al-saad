import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class UpdateKhatmahProgressDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(114)
  surahNumber!: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  fromAyah!: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  toAyah!: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(604)
  fromPage?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(604)
  toPage?: number;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}
