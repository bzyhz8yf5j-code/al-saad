import {
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export type SaadSeedCategory =
  | 'GENERAL'
  | 'QURAN'
  | 'COMMUNITY'
  | 'FAMILY'
  | 'OTHER';

export class CreateSaadSeedDto {
  @IsString()
  @MinLength(4)
  @MaxLength(120)
  title!: string;

  @IsString()
  @MinLength(12)
  @MaxLength(1000)
  idea!: string;

  @IsOptional()
  @IsString()
  @IsIn(['GENERAL', 'QURAN', 'COMMUNITY', 'FAMILY', 'OTHER'])
  category?: SaadSeedCategory;
}
