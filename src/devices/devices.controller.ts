import {
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { QueryFailedError, Repository } from 'typeorm';
import { JwtAuthGuard, Roles, RolesGuard, UserRole } from '../common/auth';
import { Device, DeviceGrade, DeviceStatus } from './device.entity';
class DeviceDto {
  @IsString() serialNumber: string;
  @IsString() brand: string;
  @IsString() model: string;
  @IsOptional() @IsEnum(DeviceGrade) grade?: DeviceGrade;
}
class UpdateDeviceStatusDto {
  @IsEnum(DeviceStatus) status: DeviceStatus;
  @IsOptional() @IsEnum(DeviceGrade) grade?: DeviceGrade;
}
@Controller('devices')
@UseGuards(JwtAuthGuard, RolesGuard)
export class DevicesController {
  constructor(@InjectRepository(Device) private repo: Repository<Device>) {}
  @Get() all() {
    return this.repo.find();
  }
  @Get(':id') async one(@Param('id', ParseIntPipe) id: number) {
    const device = await this.repo.findOneBy({ id });
    if (!device) throw new NotFoundException('Device not found.');
    return device;
  }
  @Post() async create(@Body() dto: DeviceDto) {
    if (await this.repo.existsBy({ serialNumber: dto.serialNumber }))
      throw new ConflictException('A device with this serial number already exists.');
    return this.repo.save(this.repo.create(dto));
  }
  /** Le technicien met à jour le statut (et éventuellement le grade) de l'appareil. */
  @Patch(':id/status') async updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateDeviceStatusDto,
  ) {
    const device = await this.repo.findOneBy({ id });
    if (!device) throw new NotFoundException('Device not found.');
    return this.repo.save(this.repo.merge(device, dto));
  }
  @Delete(':id') @Roles(UserRole.ADMIN) async remove(@Param('id', ParseIntPipe) id: number) {
    try {
      const { affected } = await this.repo.delete(id);
      if (!affected) throw new NotFoundException('Device not found.');
    } catch (e) {
      if (e instanceof QueryFailedError)
        throw new ConflictException('This device has interventions and cannot be deleted.');
      throw e;
    }
    return { message: 'Device deleted.' };
  }
}
