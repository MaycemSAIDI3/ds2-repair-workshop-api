import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard, Roles, RolesGuard, UserRole } from '../common/auth';

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  /** Infos de l'utilisateur connecté (d'après le token), réservé à l'admin. */
  @Get('profile')
  @Roles(UserRole.ADMIN)
  profile(@Req() req: any) {
    return req.user;
  }
}
