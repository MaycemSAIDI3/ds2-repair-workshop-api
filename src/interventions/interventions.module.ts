import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Device } from '../devices/device.entity';
import { SparePart } from '../parts/part.entity';
import { Intervention } from './intervention.entity';
import { InterventionsController } from './interventions.controller';
import { InterventionsService } from './interventions.service';
@Module({
  imports: [TypeOrmModule.forFeature([Intervention, Device, SparePart])],
  controllers: [InterventionsController],
  providers: [InterventionsService],
})
export class InterventionsModule {}
