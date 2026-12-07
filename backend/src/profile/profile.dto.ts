import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail, IsOptional, IsString, Matches, MaxLength, MinLength,
} from 'class-validator';

const trim = ({ value }) => (typeof value === 'string' ? value.trim() : value);

export class UpdateProfileDto {
  @ApiPropertyOptional({ example: 'Ali' })
  @IsOptional() @Transform(trim) @IsString() @MaxLength(60)
  firstName?: string | null;

  @ApiPropertyOptional({ example: 'Valiyev' })
  @IsOptional() @Transform(trim) @IsString() @MaxLength(60)
  lastName?: string | null;

  @ApiPropertyOptional({ example: 'ali@example.com', description: "null — o'chirish" })
  @IsOptional() @Transform(trim) @IsEmail() @MaxLength(255)
  email?: string | null;

  @ApiPropertyOptional({ example: '+998901234567', description: "null — o'chirish" })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.replace(/[\s()-]/g, '') : value))
  @Matches(/^\+?[0-9]{9,15}$/, { message: "Telefon raqami noto'g'ri" })
  phone?: string | null;
}

export class ChangePasswordDto {
  @ApiProperty() @IsString() currentPassword: string;
  @ApiProperty({ example: 'yangi-parol' })
  @IsString() @MinLength(8) @MaxLength(72) // bcrypt 72 bayt bilan cheklangan
  newPassword: string;
}
