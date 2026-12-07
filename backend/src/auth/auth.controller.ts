import { Body, Controller, Get, Post, Req } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../common/roles.decorator';
import { ForgotPasswordDto, LoginDto, RegisterDto, ResetPasswordDto } from './auth.dto';
import { AuthService } from './auth.service';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService) {}

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Roles('public') @Post('register')
  register(@Body() dto: RegisterDto) { return this.auth.register(dto); }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Roles('public') @Post('login')
  login(@Body() dto: LoginDto, @Req() req) { return this.auth.login(dto, req.ip); }

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Roles('public') @Post('forgot-password')
  forgot(@Body() dto: ForgotPasswordDto) { return this.auth.forgotPassword(dto); }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Roles('public') @Post('reset-password')
  reset(@Body() dto: ResetPasswordDto) { return this.auth.resetPassword(dto); }

  @ApiBearerAuth() @Roles('admin', 'user') @Get('me')
  me(@Req() req) { return { id: req.user.sub, username: req.user.username, role: req.user.role }; }
}
