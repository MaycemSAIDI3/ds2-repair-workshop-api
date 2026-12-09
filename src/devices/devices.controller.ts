import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { Repository } from 'typeorm';
import { JwtAuthGuard, Roles, RolesGuard, UserRole } from '../common/auth';
import { Device, DeviceGrade } from './device.entity';
class DeviceDto {
  @IsString() serialNumber: string;
  @IsString() brand: string;
  @IsString() model: string;
  @IsOptional() @IsEnum(DeviceGrade) grade?: DeviceGrade;
}
@Controller('devices')
@UseGuards(JwtAuthGuard, RolesGuard)
export class DevicesController {
  constructor(@InjectRepository(Device) private repo: Repository<Device>) {}
  @Get() all() {
    return this.repo.find();
  }
  @Post() create(@Body() dto: DeviceDto) {
    return this.repo.save(this.repo.create(dto));
  }
  @Delete(':id') @Roles(UserRole.ADMIN) async remove(@Param('id') id: number) {
    await this.repo.delete(id);
    return { message: 'Device deleted.' };
  }
}
