import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import {
  MEMBER_STATUS_KINDS,
  type MemberStatusKindInput,
} from './create-member-status.dto';

export class CreateMemberStatusMediaDto {
  @IsIn(MEMBER_STATUS_KINDS)
  kind!: MemberStatusKindInput;

  @IsOptional()
  @IsString()
  @MaxLength(600)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  body?: string;
}
