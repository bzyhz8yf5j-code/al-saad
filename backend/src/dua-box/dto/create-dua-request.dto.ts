import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export const DUA_REQUEST_CATEGORIES = [
  'GENERAL',
  'HEALTH',
  'RELIEF',
  'FAMILY',
  'GUIDANCE',
  'PROVISION',
  'OTHER',
] as const;

export const DUA_REQUEST_VISIBILITIES = ['MEMBERS', 'PRIVATE'] as const;

export type DuaRequestCategoryInput =
  (typeof DUA_REQUEST_CATEGORIES)[number];
export type DuaRequestVisibilityInput =
  (typeof DUA_REQUEST_VISIBILITIES)[number];

export class CreateDuaRequestDto {
  @IsString()
  @MinLength(5)
  @MaxLength(1000)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  body!: string;

  @IsIn(DUA_REQUEST_CATEGORIES)
  category!: DuaRequestCategoryInput;

  @IsIn(DUA_REQUEST_VISIBILITIES)
  visibility!: DuaRequestVisibilityInput;

  @IsOptional()
  @IsBoolean()
  isAnonymous?: boolean;
}
