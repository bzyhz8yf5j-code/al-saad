import { IsIn } from 'class-validator';

export class UpdateMemorialStatusDto {
  @IsIn(['ACTIVE', 'HIDDEN'])
  status!: 'ACTIVE' | 'HIDDEN';
}
