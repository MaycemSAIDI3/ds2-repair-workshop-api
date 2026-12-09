import { Body, Controller, HttpCode, Post, Req, UseGuards } from '@nestjs/common';
import { IsEmail, IsEnum, IsOptional, IsString, MinLength } from 'class-validator';
import { OptionalJwtAuthGuard, UserRole } from '../common/auth';
import { AuthService } from './auth.service';
class RegisterDto {
  @IsEmail() email: string;
  @IsString() username: string;
  @MinLength(6) password: string;
  @IsOptional() @IsEnum(UserRole) role?: UserRole;
}
class LoginDto {
  @IsEmail() email: string;
  @IsString() password: string;
}
@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService) {}
  @Post('register') @UseGuards(OptionalJwtAuthGuard) register(
    @Body() dto: RegisterDto,
    @Req() req: any,
  ) {
    return this.auth.register(dto, req.user);
  }
  @Post('login') @HttpCode(200) login(@Body() dto: LoginDto) {
    return this.auth.login(dto.email, dto.password);
  }
}
