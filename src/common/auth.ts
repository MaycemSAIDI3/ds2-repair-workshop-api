import { CanActivate, ExecutionContext, Injectable, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
export enum UserRole {
  ADMIN = 'ADMIN',
  TECH = 'TECH',
}
export const Roles = (...roles: UserRole[]) => SetMetadata('roles', roles);
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
/** Lit le token s'il est présent, sans bloquer la requête s'il est absent. */
@Injectable()
export class OptionalJwtAuthGuard extends AuthGuard('jwt') {
  handleRequest(err: any, user: any) {
    return user || null;
  }
}
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}
  canActivate(context: ExecutionContext) {
    const roles = this.reflector.getAllAndOverride<UserRole[]>('roles', [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!roles) return true;
    return roles.includes(context.switchToHttp().getRequest().user?.role);
  }
}
