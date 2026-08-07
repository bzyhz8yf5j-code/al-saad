import { IsOptional, IsString, MaxLength } from 'class-validator';

export class InviteMemberToGroupDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  message?: string | null;
}
