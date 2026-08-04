import { Type } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';

export class SaveReadingProgressDto {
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

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(604)
  pageNumber!: number;
}
