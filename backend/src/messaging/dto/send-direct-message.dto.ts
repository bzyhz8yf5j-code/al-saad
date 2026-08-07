import { IsString, MaxLength } from 'class-validator';

export class SendDirectMessageDto {
  @IsString()
  @MaxLength(4000)
  body!: string;
}
