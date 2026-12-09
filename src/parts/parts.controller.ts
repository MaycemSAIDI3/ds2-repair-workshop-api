import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsInt, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { Repository } from 'typeorm';
import { JwtAuthGuard, Roles, RolesGuard, UserRole } from '../common/auth';
import { SparePart } from './part.entity';
class PartDto {
  @IsString() name: string;
  @IsInt() @Min(0) stock: number;
  @IsNumber() @Min(0) price: number;
}
class UpdatePartDto {
  @IsOptional() @IsInt() @Min(0) stock?: number;
  @IsOptional() @IsNumber() @Min(0) price?: number;
}
@Controller('parts')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PartsController {
  constructor(@InjectRepository(SparePart) private repo: Repository<SparePart>) {}
  @Get() all() {
    return this.repo.find();
  }
  @Post() @Roles(UserRole.ADMIN) create(@Body() dto: PartDto) {
    return this.repo.save(this.repo.create(dto));
  }
  @Patch(':id') @Roles(UserRole.ADMIN) update(@Param('id') id: number, @Body() dto: UpdatePartDto) {
    return this.repo.save({ id, ...dto });
  }
  @Delete(':id') @Roles(UserRole.ADMIN) async remove(@Param('id') id: number) {
    await this.repo.delete(id);
    return { message: 'Part deleted.' };
  }
}
