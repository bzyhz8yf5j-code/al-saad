import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

const GROUP_KINDS = [
  'QURAN_MEMORIZATION',
  'QURAN_RECITATION',
  'QURAN_TAFSIR',
] as const;
const GROUP_AUDIENCES = ['MEN', 'WOMEN'] as const;
const GROUP_JOIN_MODES = ['INVITE_ONLY', 'OPEN'] as const;

export class CreateMemberGroupDto {
  @IsString()
  @Length(2, 150)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string | null;

  @IsIn(GROUP_KINDS)
  kind!: (typeof GROUP_KINDS)[number];

  @IsIn(GROUP_AUDIENCES)
  audience!: (typeof GROUP_AUDIENCES)[number];

  @IsIn(GROUP_JOIN_MODES)
  joinMode!: (typeof GROUP_JOIN_MODES)[number];

  @IsInt()
  @Min(2)
  @Max(100)
  capacity!: number;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  scheduleLabel?: string | null;
}
