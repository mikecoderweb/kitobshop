import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { REVIEW_STATUSES } from './review.entity';

export class CreateReviewDto {
  @ApiProperty({ example: 1 }) @IsInt() bookId: number;
  @ApiProperty({ example: 5, minimum: 1, maximum: 5 }) @IsInt() @Min(1) @Max(5) rating: number;
  @ApiPropertyOptional({ example: 'Juda yaxshi kitob' }) @IsOptional() @IsString() @MaxLength(2000) body?: string;
}

export class UpdateReviewDto {
  @ApiPropertyOptional({ example: 4 }) @IsOptional() @IsInt() @Min(1) @Max(5) rating?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(2000) body?: string;
}

export class ModerateReviewDto {
  @ApiProperty({ enum: REVIEW_STATUSES }) @IsIn([...REVIEW_STATUSES]) status: string;
}
