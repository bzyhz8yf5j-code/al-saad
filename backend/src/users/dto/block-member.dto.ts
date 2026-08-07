import { IsOptional, IsString, MaxLength } from 'class-validator';

export class BlockMemberDto {
  @IsOptional()
  @IsString()
  @MaxLength(255)
  reason?: string;
}
