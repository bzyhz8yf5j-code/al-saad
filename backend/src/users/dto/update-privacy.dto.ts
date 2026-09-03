import { IsBoolean, IsEnum, IsOptional } from 'class-validator';
import { ProfileVisibility } from '../../../generated/prisma/enums';

export class UpdatePrivacyDto {
  @IsOptional()
  @IsEnum(ProfileVisibility)
  profileVisibility?: ProfileVisibility;

  @IsOptional()
  @IsBoolean()
  showFullName?: boolean;

  @IsOptional()
  @IsBoolean()
  showBirthDate?: boolean;

  @IsOptional()
  @IsBoolean()
  showGender?: boolean;

  @IsOptional()
  @IsBoolean()
  showCountry?: boolean;

  @IsOptional()
  @IsBoolean()
  showCity?: boolean;

  @IsOptional()
  @IsBoolean()
  showBiography?: boolean;

  @IsOptional()
  @IsBoolean()
  showOnlineStatus?: boolean;

  @IsOptional()
  @IsBoolean()
  allowDirectMessages?: boolean;

  @IsOptional()
  @IsBoolean()
  allowGroupInvites?: boolean;
}
