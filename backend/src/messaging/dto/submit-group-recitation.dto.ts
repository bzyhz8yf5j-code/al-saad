import { Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  Length,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

export class SubmitGroupRecitationDto {
  @IsString()
  @Length(2, 150)
  title!: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(114)
  surahNumber?: number;

  @ValidateIf((value) => value.fromAyah !== undefined || value.toAyah !== undefined)
  @Type(() => Number)
  @IsInt()
  @Min(1)
  fromAyah?: number;

  @ValidateIf((value) => value.fromAyah !== undefined || value.toAyah !== undefined)
  @Type(() => Number)
  @IsInt()
  @Min(1)
  toAyah?: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}
