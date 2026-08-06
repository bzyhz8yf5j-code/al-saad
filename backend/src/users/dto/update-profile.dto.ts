import { Type } from 'class-transformer';
import {
  IsDate,
  IsEnum,
  IsISO31661Alpha2,
  IsOptional,
  IsString,
  Length,
  MaxLength,
} from 'class-validator';
import { Gender } from '../../../generated/prisma/enums';

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @Length(2, 255)
  fullName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  displayName?: string | null;

  @IsOptional()
  @IsEnum(Gender)
  gender?: Gender;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  birthDate?: Date | null;

  @IsOptional()
  @IsISO31661Alpha2()
  countryCode?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  city?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  avatarUrl?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  biography?: string | null;
}
