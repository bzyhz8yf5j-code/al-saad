import { Transform } from 'class-transformer';
import { IsIn, IsString, MaxLength, MinLength } from 'class-validator';

export const MEMBER_STATUS_KINDS = ['POST', 'PRAYER'] as const;
export type MemberStatusKindInput = (typeof MEMBER_STATUS_KINDS)[number];

export class CreateMemberStatusDto {
  @IsIn(MEMBER_STATUS_KINDS)
  kind!: MemberStatusKindInput;

  @IsString()
  @MinLength(1)
  @MaxLength(600)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  body!: string;
}
