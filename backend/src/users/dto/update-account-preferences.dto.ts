import { IsBoolean, IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { LanguageCode } from '../../../generated/prisma/enums';

export class UpdateAccountPreferencesDto {
  @IsOptional()
  @IsEnum(LanguageCode)
  preferredLanguage?: LanguageCode;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  timezone?: string;

  @IsOptional()
  @IsBoolean()
  personalizationEnabled?: boolean;

  @IsOptional()
  @IsBoolean()
  nearbyMosqueSuggestions?: boolean;

  @IsOptional()
  @IsBoolean()
  lightModeEnabled?: boolean;

  @IsOptional()
  @IsBoolean()
  contentSuggestionsEnabled?: boolean;
}
