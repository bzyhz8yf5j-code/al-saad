import { IsBoolean, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class MajalisLiveRoleDto {
  @IsIn(['LISTENER', 'SPEAKER', 'MODERATOR'])
  role!: 'LISTENER' | 'SPEAKER' | 'MODERATOR';
}

export class MajalisLiveReasonDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}

export class MajalisLiveMicDto {
  @IsBoolean()
  enabled!: boolean;
}
