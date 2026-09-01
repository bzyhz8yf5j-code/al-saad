import {
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export const SAAD_SEED_CATEGORIES = [
  'GENERAL',
  'QURAN',
  'COMMUNITY',
  'FAMILY',
  'OTHER',
] as const;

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
  @IsIn(SAAD_SEED_CATEGORIES)
  category?: (typeof SAAD_SEED_CATEGORIES)[number];
}
