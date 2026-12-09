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
import { IsInt, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { QueryFailedError, Repository } from 'typeorm';
import { JwtAuthGuard, Roles, RolesGuard, UserRole } from '../common/auth';
import { SparePart } from './part.entity';
class PartDto {
  @IsString() name: string;
  @IsInt() @Min(0) stock: number;
  @IsNumber() @Min(0) price: number;
}
class UpdatePartDto {
  @IsOptional() @IsString() name?: string;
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
  @Patch(':id') @Roles(UserRole.ADMIN) async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePartDto,
  ) {
    const part = await this.repo.findOneBy({ id });
    if (!part) throw new NotFoundException('Part not found.');
    return this.repo.save(this.repo.merge(part, dto));
  }
  @Delete(':id') @Roles(UserRole.ADMIN) async remove(@Param('id', ParseIntPipe) id: number) {
    try {
      const { affected } = await this.repo.delete(id);
      if (!affected) throw new NotFoundException('Part not found.');
    } catch (e) {
      if (e instanceof QueryFailedError)
        throw new ConflictException('This part is used by an intervention.');
      throw e;
    }
    return { message: 'Part deleted.' };
  }
}
