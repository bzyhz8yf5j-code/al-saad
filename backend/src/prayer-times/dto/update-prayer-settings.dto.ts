import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsISO31661Alpha2,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  PrayerAlertMode,
  PrayerCalculationMethod,
  PrayerLocationMode,
  PrayerMadhab,
  PrayerSoundMode,
} from '../../../generated/prisma/enums';

export class UpdatePrayerSettingsDto {
  @IsOptional()
  @IsEnum(PrayerLocationMode)
  locationMode?: PrayerLocationMode;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  city?: string | null;

  @IsOptional()
  @IsISO31661Alpha2()
  countryCode?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 6 })
  @Min(-90)
  @Max(90)
  latitude?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 6 })
  @Min(-180)
  @Max(180)
  longitude?: number | null;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  timezone?: string;

  @IsOptional()
  @IsBoolean()
  locationConsent?: boolean;

  @IsOptional()
  @IsEnum(PrayerCalculationMethod)
  calculationMethod?: PrayerCalculationMethod;

  @IsOptional()
  @IsEnum(PrayerMadhab)
  madhab?: PrayerMadhab;

  @IsOptional()
  @IsEnum(PrayerAlertMode)
  alertMode?: PrayerAlertMode;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(60)
  minutesBefore?: number;

  @IsOptional()
  @IsEnum(PrayerSoundMode)
  soundMode?: PrayerSoundMode;

  @IsOptional()
  @IsBoolean()
  respectQuietHours?: boolean;

  @IsOptional()
  @IsBoolean()
  fajrEnabled?: boolean;

  @IsOptional()
  @IsBoolean()
  dhuhrEnabled?: boolean;

  @IsOptional()
  @IsBoolean()
  asrEnabled?: boolean;

  @IsOptional()
  @IsBoolean()
  maghribEnabled?: boolean;

  @IsOptional()
  @IsBoolean()
  ishaEnabled?: boolean;

  @IsOptional()
  @IsBoolean()
  sunriseEnabled?: boolean;

  @IsOptional()
  @IsBoolean()
  nightPrayerEnabled?: boolean;
}
