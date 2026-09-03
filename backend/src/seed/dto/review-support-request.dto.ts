import { IsIn, IsString, MaxLength, MinLength } from 'class-validator';

export class ReviewSupportRequestDto {
  @IsString()
  @IsIn(['APPROVED', 'REJECTED'])
  status!: 'APPROVED' | 'REJECTED';

  @IsString()
  @MinLength(2)
  @MaxLength(500)
  response!: string;
}
