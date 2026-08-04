import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateUserStatusDto {
  @IsIn(['PENDING', 'ACTIVE', 'SUSPENDED'])
  status!: 'PENDING' | 'ACTIVE' | 'SUSPENDED';

  @IsOptional()
  @IsString()
  @MaxLength(255)
  reason?: string;
}
