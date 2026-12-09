import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { IsEmail, IsEnum, IsOptional, IsString, MinLength } from 'class-validator';
import { JwtAuthGuard, OptionalJwtAuthGuard, Roles, RolesGuard, UserRole } from '../common/auth';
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
  @Post('login') login(@Body() dto: LoginDto) {
    return this.auth.login(dto.email, dto.password);
  }
  @Get('profile') @UseGuards(JwtAuthGuard, RolesGuard) @Roles(UserRole.ADMIN) profile(
    @Req() req: any,
  ) {
    const { password, ...user } = req.user;
    return user;
  }
}
