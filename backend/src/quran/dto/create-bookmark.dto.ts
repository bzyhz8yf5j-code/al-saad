import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class CreateBookmarkDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(114)
  surahNumber!: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(286)
  ayahNumber!: number;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;
}
