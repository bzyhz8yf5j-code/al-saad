import { IsIn } from 'class-validator';

export const MEMBER_DUA_REQUEST_STATUSES = [
  'OPEN',
  'ANSWERED',
  'CLOSED',
] as const;

export type MemberDuaRequestStatus =
  (typeof MEMBER_DUA_REQUEST_STATUSES)[number];

export class UpdateDuaRequestStatusDto {
  @IsIn(MEMBER_DUA_REQUEST_STATUSES)
  status!: MemberDuaRequestStatus;
}
