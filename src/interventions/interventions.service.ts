import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import { Device, DeviceStatus } from '../devices/device.entity';
import { SparePart } from '../parts/part.entity';
import { Intervention } from './intervention.entity';
@Injectable()
export class InterventionsService {
  constructor(private data: DataSource) {}
  async create(
    technicianId: number,
    data: { deviceId: number; description: string; partIds: number[] },
  ) {
    return this.data.transaction(async (manager) => {
      const device = await manager.findOne(Device, { where: { id: data.deviceId } });
      if (!device) throw new NotFoundException('Device not found.');
      const parts = await manager.findBy(SparePart, { id: In(data.partIds) });
      if (parts.length !== data.partIds.length)
        throw new NotFoundException('One or more parts do not exist.');
      if (parts.some((p) => p.stock < 1)) throw new BadRequestException('Insufficient stock.');
      for (const part of parts) {
        part.stock -= 1;
        await manager.save(part);
      }
      device.status = DeviceStatus.REPAIRING;
      await manager.save(device);
      const intervention = manager.create(Intervention, {
        description: data.description,
        device,
        technician: { id: technicianId } as any,
        parts,
      });
      return manager.save(intervention);
    });
  }
}
