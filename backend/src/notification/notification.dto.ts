import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ArrayMaxSize, IsArray, IsInt, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class AnnounceDto {
  @ApiProperty({ example: "Do'konimizda yangi kitoblar" }) @IsString() @MinLength(1) @MaxLength(150)
  title: string;

  @ApiProperty({ example: "Yangi kitoblar qo'shildi. Ko'rib chiqing!" }) @IsString() @MinLength(1) @MaxLength(2000)
  body: string;

  @ApiPropertyOptional({ description: "Bo'sh qoldirilsa — barcha foydalanuvchilarga" })
  @IsOptional() @IsArray() @ArrayMaxSize(1000) @IsInt({ each: true })
  userIds?: number[];
}
