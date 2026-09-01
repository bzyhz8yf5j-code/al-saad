import { IsBoolean, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export const ASSIGNABLE_SUPERVISION_ROLES = [
  'PLATFORM_ADMIN',
  'MODERATION_REVIEWER',
] as const;

export type AssignableSupervisionRole =
  (typeof ASSIGNABLE_SUPERVISION_ROLES)[number];

export class UpdateUserRoleDto {
  @IsIn([...ASSIGNABLE_SUPERVISION_ROLES])
  roleCode!: AssignableSupervisionRole;

  @IsBoolean()
  assigned!: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  reason?: string;
}
