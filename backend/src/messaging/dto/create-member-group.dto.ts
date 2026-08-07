import { IsOptional, IsString, Length, MaxLength } from 'class-validator';

export class CreateMemberGroupDto {
  @IsString()
  @Length(2, 150)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string | null;
}
