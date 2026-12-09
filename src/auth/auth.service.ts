import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { Repository } from 'typeorm';
import { UserRole } from '../common/auth';
import { User } from '../users/user.entity';
@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private users: Repository<User>,
    private jwt: JwtService,
  ) {}
  async register(
    data: { email: string; username: string; password: string; role?: UserRole },
    creator?: User,
  ) {
    if (data.role === UserRole.ADMIN && creator?.role !== UserRole.ADMIN)
      throw new UnauthorizedException('Only an admin can create another admin.');
    if (await this.users.findOne({ where: [{ email: data.email }, { username: data.username }] }))
      throw new ConflictException('Email or username already exists.');
    const user = this.users.create({
      ...data,
      role: data.role ?? UserRole.TECH,
      password: await bcrypt.hash(data.password, 10),
    });
    const saved = await this.users.save(user);
    return { id: saved.id, email: saved.email, username: saved.username, role: saved.role };
  }
  async login(email: string, password: string) {
    const user = await this.users.findOneBy({ email });
    if (!user || !(await bcrypt.compare(password, user.password)))
      throw new UnauthorizedException('Invalid credentials.');
    return {
      access_token: await this.jwt.signAsync(
        { sub: user.id, role: user.role },
        { secret: process.env.JWT_SECRET, expiresIn: process.env.JWT_EXPIRES_IN ?? '1d' },
      ),
    };
  }
}
