import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { ORDER_STATUSES, PAYMENT_STATUSES } from './order.entity';

export class CreateOrderDto {
  @ApiProperty({ example: 'Ali' }) @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString() @IsNotEmpty() @MaxLength(100) customer_name: string;
  @ApiProperty({ example: 2 }) @IsInt() @Min(1) @Max(1000) quantity: number;
  @ApiProperty({ example: 1 }) @IsInt() @Min(1) @Max(2147483647) bookId: number;
}

/** Admin: holat va to'lov holatini o'zgartirish. Narx bu yerda qabul qilinmaydi. */
export class UpdateOrderStatusDto {
  @ApiPropertyOptional({ enum: ORDER_STATUSES }) @IsOptional() @IsIn([...ORDER_STATUSES]) status?: string;
  @ApiPropertyOptional({ enum: PAYMENT_STATUSES }) @IsOptional() @IsIn([...PAYMENT_STATUSES]) paymentStatus?: string;
}
