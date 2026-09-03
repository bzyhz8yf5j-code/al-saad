import { IsIn, IsString, MaxLength, MinLength } from 'class-validator';

export type SupportRequestTopic =
  | 'ACCOUNT'
  | 'MESSAGING'
  | 'PRIVACY'
  | 'LOCATION'
  | 'PERFORMANCE'
  | 'CONTENT'
  | 'OTHER';

export class CreateSupportRequestDto {
  @IsString()
  @IsIn([
    'ACCOUNT',
    'MESSAGING',
    'PRIVACY',
    'LOCATION',
    'PERFORMANCE',
    'CONTENT',
    'OTHER',
  ])
  topic!: SupportRequestTopic;

  @IsString()
  @MinLength(4)
  @MaxLength(120)
  subject!: string;

  @IsString()
  @MinLength(12)
  @MaxLength(1000)
  details!: string;
}
