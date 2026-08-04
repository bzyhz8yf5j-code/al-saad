import { IsIn } from 'class-validator';

export class UpdateMemorizationPlanStatusDto {
  @IsIn(['ACTIVE', 'PAUSED', 'COMPLETED', 'CANCELLED'])
  status!: 'ACTIVE' | 'PAUSED' | 'COMPLETED' | 'CANCELLED';
}
