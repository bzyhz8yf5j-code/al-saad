import { IsString, Length, MaxLength } from 'class-validator';

export class CreateFamilyWirdDto {
  @IsString()
  @Length(2, 150)
  title!: string;

  @IsString()
  @Length(2, 1000)
  body!: string;
}
