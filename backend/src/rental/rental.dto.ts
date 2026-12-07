import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNumber, IsOptional, Max, Min } from 'class-validator';

export class RentalOptionDto {
  @ApiProperty({ example: 1 }) @IsInt() bookId: number;
  @ApiProperty({ example: 14 }) @IsInt() @Min(1) @Max(365) days: number;
  @ApiProperty({ example: 5000 }) @IsNumber() @Min(0) price: number;
}

export class UpdateRentalOptionDto {
  @ApiPropertyOptional({ example: 21 }) @IsOptional() @IsInt() @Min(1) @Max(365) days?: number;
  @ApiPropertyOptional({ example: 7000 }) @IsOptional() @IsNumber() @Min(0) price?: number;
}

export class RequestRentalDto {
  @ApiProperty({ example: 1 }) @IsInt() bookId: number;
  @ApiProperty({ example: 1 }) @IsInt() optionId: number;
}

export class ExtendRentalDto {
  @ApiProperty({ example: 1, description: 'Shu kitobning ijara muddati (option)' }) @IsInt() optionId: number;
}
