import { IsBoolean, IsOptional, Matches } from 'class-validator';

export class UpdateFamilyReminderDto {
  @IsBoolean()
  enabled!: boolean;

  @IsOptional()
  @Matches(/^(?:[01]\d|2[0-3]):[0-5]\d$/)
  time?: string | null;
}
