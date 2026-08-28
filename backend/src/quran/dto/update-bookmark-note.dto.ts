import { IsString, MaxLength } from 'class-validator';

export class UpdateBookmarkNoteDto {
  @IsString()
  @MaxLength(1000)
  note!: string;
}
