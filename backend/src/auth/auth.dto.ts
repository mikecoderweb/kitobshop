import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'admin' }) @IsString() username: string;
  @ApiProperty({ example: 'admin12345' }) @IsString() password: string;
}

export class RegisterDto {
  @ApiProperty({ example: 'ali' }) @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString() @MinLength(3) @MaxLength(32) username: string;
  @ApiProperty({ example: 'sinov-Parol-77' }) @IsString() @MinLength(8) @MaxLength(72) password: string;
  @ApiProperty({ example: 'ali@example.uz', required: false, description: "Parolni tiklash uchun (ixtiyoriy)" })
  @IsOptional() @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsEmail() @MaxLength(255) email?: string;
}

export class ForgotPasswordDto {
  @ApiProperty({ example: 'ali@example.uz' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsEmail() email: string;
}

export class ResetPasswordDto {
  @ApiProperty() @IsString() @MinLength(20) @MaxLength(200) token: string;
  @ApiProperty({ example: 'yangisinov-Parol-77' }) @IsString() @MinLength(8) @MaxLength(72) password: string;
}
