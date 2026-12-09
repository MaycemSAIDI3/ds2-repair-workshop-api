import {
  Column,
  CreateDateColumn,
  Entity,
  JoinTable,
  ManyToMany,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Device } from '../devices/device.entity';
import { SparePart } from '../parts/part.entity';
import { User } from '../users/user.entity';
@Entity()
export class Intervention {
  @PrimaryGeneratedColumn() id: number;
  @CreateDateColumn() date: Date;
  @Column() description: string;
  @ManyToOne(() => Device, (d) => d.interventions, { eager: true }) device: Device;
  @ManyToOne(() => User, (u) => u.interventions, { eager: true }) technician: User;
  @ManyToMany(() => SparePart, { eager: true }) @JoinTable() parts: SparePart[];
}
