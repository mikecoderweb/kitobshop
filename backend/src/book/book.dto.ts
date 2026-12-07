import { LANGUAGES } from '../common/languages';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { BOOK_FORMATS } from './book.entity';

export class CreateBookDto {
  @ApiProperty({ example: 'O\'tkan kunlar' }) @IsString() @IsNotEmpty() title: string;
  @ApiProperty({ example: 'Abdulla Qodiriy' }) @IsString() @IsNotEmpty() author: string;
  @ApiProperty({ example: 45000 }) @IsNumber() @Min(0) price: number;
  @ApiPropertyOptional({ default: false }) @IsOptional() @IsBoolean() is_featured?: boolean;
  @ApiProperty({ example: 1 }) @IsInt() categoryId: number;
  @ApiPropertyOptional({ enum: LANGUAGES, default: 'uz' }) @IsOptional() @IsIn(LANGUAGES as unknown as string[]) language?: string;
  @ApiPropertyOptional({ example: 3, default: 0 }) @IsOptional() @IsInt() @Min(0) availableCopies?: number;
  @ApiPropertyOptional({ enum: BOOK_FORMATS, default: 'physical' }) @IsOptional() @IsIn([...BOOK_FORMATS]) format?: string;
}
export class UpdateBookDto extends PartialType(CreateBookDto) {}
