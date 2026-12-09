import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import { Device, DeviceStatus } from '../devices/device.entity';
import { SparePart } from '../parts/part.entity';
import { Intervention } from './intervention.entity';
@Injectable()
export class InterventionsService {
  constructor(private data: DataSource) {}
  /**
   * Crée une intervention dans une transaction :
   * 1. le technicien connecté en est l'auteur
   * 2. le stock des pièces est vérifié puis décrémenté (400 si insuffisant)
   * 3. l'appareil passe en REPAIRING
   * Une pièce répétée dans partIds compte pour plusieurs unités.
   */
  async create(
    technicianId: number,
    data: { deviceId: number; description: string; partIds: number[] },
  ) {
    return this.data.transaction(async (manager) => {
      const device = await manager.findOne(Device, { where: { id: data.deviceId } });
      if (!device) throw new NotFoundException('Device not found.');

      const quantities = new Map<number, number>();
      for (const id of data.partIds) quantities.set(id, (quantities.get(id) ?? 0) + 1);

      // Verrou en écriture : deux interventions simultanées ne peuvent pas
      // consommer la même dernière pièce.
      const parts = quantities.size
        ? await manager.find(SparePart, {
            where: { id: In([...quantities.keys()]) },
            lock: { mode: 'pessimistic_write' },
          })
        : [];
      if (parts.length !== quantities.size)
        throw new NotFoundException('One or more parts do not exist.');

      const missing = parts.filter((p) => p.stock < quantities.get(p.id)!);
      if (missing.length)
        throw new BadRequestException(
          `Insufficient stock for: ${missing.map((p) => p.name).join(', ')}.`,
        );

      for (const part of parts) {
        part.stock -= quantities.get(part.id)!;
        await manager.save(part);
      }
      device.status = DeviceStatus.REPAIRING;
      await manager.save(device);

      const intervention = manager.create(Intervention, {
        description: data.description,
        device,
        technician: { id: technicianId },
        parts,
      });
      return manager.save(intervention);
    });
  }
}
