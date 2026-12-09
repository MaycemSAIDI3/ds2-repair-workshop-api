import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { UserRole } from '../common/auth';
import { Intervention } from '../interventions/intervention.entity';
@Entity()
export class User {
  @PrimaryGeneratedColumn() id: number;
  @Column({ unique: true }) email: string;
  @Column({ unique: true }) username: string;
  @Column() password: string;
  @Column({ type: 'enum', enum: UserRole, default: UserRole.TECH }) role: UserRole;
  @OneToMany(() => Intervention, (i) => i.technician) interventions: Intervention[];
}
