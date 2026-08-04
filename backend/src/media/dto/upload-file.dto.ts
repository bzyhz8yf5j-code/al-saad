import { IsIn, IsOptional } from 'class-validator';

export class UploadFileDto {
  @IsOptional()
  @IsIn(['PRIVATE', 'PROTECTED', 'PUBLIC'])
  visibility: 'PRIVATE' | 'PROTECTED' | 'PUBLIC' = 'PRIVATE';
}
