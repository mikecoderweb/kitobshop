import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class CreateNoteDto {
  @ApiPropertyOptional({ example: 125, description: 'Audio: soniya, PDF: sahifa' }) @IsOptional() @IsInt() @Min(0) @Max(10_000_000) pos?: number;
  @ApiProperty({ example: 'Qiziq joy', required: false }) @IsOptional() @IsString() @MaxLength(500) text?: string;
}

export class ProgressDto {
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) @Max(100_000) page?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(10_000_000) time?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(10_000_000) dur?: number;
}

export class SetListDto {
  @ApiProperty({ enum: ['later', 'done'], nullable: true, description: "To'plam nomi; null — to'plamdan chiqarish" })
  @IsOptional() @IsIn(['later', 'done']) list?: 'later' | 'done' | null;
}
