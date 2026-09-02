import { IsIn, IsObject, Matches } from 'class-validator';

export class LiveSessionSignalDto {
  @Matches(/^[a-z]{3}_[0-9a-f]{16}$/i)
  targetMemberPublicId!: string;

  @IsIn(['OFFER', 'ANSWER', 'ICE_CANDIDATE'])
  kind!: 'OFFER' | 'ANSWER' | 'ICE_CANDIDATE';

  @IsObject()
  payload!: Record<string, unknown>;
}
