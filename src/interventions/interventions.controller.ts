import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsArray, IsInt, IsNotEmpty, IsString } from 'class-validator';
import { Repository } from 'typeorm';
import { JwtAuthGuard, Roles, RolesGuard, UserRole } from '../common/auth';
import { Intervention } from './intervention.entity';
import { InterventionsService } from './interventions.service';
class InterventionDto {
  @IsInt() deviceId: number;
  @IsString() @IsNotEmpty() description: string;
  @IsArray() @IsInt({ each: true }) partIds: number[];
}
@Controller('interventions')
@UseGuards(JwtAuthGuard, RolesGuard)
export class InterventionsController {
  constructor(
    private service: InterventionsService,
    @InjectRepository(Intervention) private repo: Repository<Intervention>,
  ) {}
  @Get() all() {
    return this.repo.find();
  }
  @Post() @Roles(UserRole.TECH) create(@Req() req: any, @Body() dto: InterventionDto) {
    return this.service.create(req.user.id, dto);
  }
}
