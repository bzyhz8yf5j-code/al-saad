import { IsBoolean } from 'class-validator';

export class UpdateDeviceTrustDto {
  @IsBoolean()
  isTrusted!: boolean;
}
