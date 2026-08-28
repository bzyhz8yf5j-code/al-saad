import { IsIn } from 'class-validator';

export const MEMBER_KHATMAH_STATUSES = ['ACTIVE', 'PAUSED', 'CANCELLED'] as const;
export type MemberKhatmahStatus = (typeof MEMBER_KHATMAH_STATUSES)[number];

export class UpdateKhatmahStatusDto {
  @IsIn(MEMBER_KHATMAH_STATUSES)
  status!: MemberKhatmahStatus;
}
