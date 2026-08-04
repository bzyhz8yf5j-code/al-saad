import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateUserStatusDto {
  @IsIn(['PENDING', 'ACTIVE', 'SUSPENDED', 'DELETED'])
  status!: 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'DELETED';

  @IsOptional()
  @IsString()
  @MaxLength(255)
  reason?: string;
}
