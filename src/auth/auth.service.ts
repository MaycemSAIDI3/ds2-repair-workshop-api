import {
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  OnApplicationBootstrap,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { Repository } from 'typeorm';
import { UserRole } from '../common/auth';
import { User } from '../users/user.entity';
@Injectable()
export class AuthService implements OnApplicationBootstrap {
  private readonly logger = new Logger(AuthService.name);
  constructor(
    @InjectRepository(User) private users: Repository<User>,
    private jwt: JwtService,
    private config: ConfigService,
  ) {}
  /** Crée le premier administrateur à partir du .env s'il n'en existe aucun. */
  async onApplicationBootstrap() {
    const email = this.config.get<string>('ADMIN_EMAIL');
    const password = this.config.get<string>('ADMIN_PASSWORD');
    if (!email || !password) return;
    if (await this.users.existsBy({ role: UserRole.ADMIN })) return;
    await this.users.save(
      this.users.create({
        email,
        username: this.config.get<string>('ADMIN_USERNAME') ?? 'admin',
        password: await bcrypt.hash(password, 10),
        role: UserRole.ADMIN,
      }),
    );
    this.logger.log(`Administrateur initial créé : ${email}`);
  }
  async register(
    data: { email: string; username: string; password: string; role?: UserRole },
    creator?: User,
  ) {
    if (data.role === UserRole.ADMIN && creator?.role !== UserRole.ADMIN)
      throw new ForbiddenException('Only an admin can create another admin.');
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
    const user = await this.users.findOne({
      where: { email },
      select: { id: true, role: true, password: true },
    });
    if (!user || !(await bcrypt.compare(password, user.password)))
      throw new UnauthorizedException('Invalid credentials.');
    return {
      access_token: await this.jwt.signAsync({ sub: user.id, role: user.role }),
    };
  }
}
