import { IsIn } from 'class-validator';

const MANAGED_ROLES = ['MODERATOR', 'MEMBER'] as const;

export class UpdateGroupMemberRoleDto {
  @IsIn(MANAGED_ROLES)
  role!: (typeof MANAGED_ROLES)[number];
}
