import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
@Entity()
export class SparePart {
  @PrimaryGeneratedColumn() id: number;
  @Column({ unique: true }) name: string;
  @Column({ type: 'int', default: 0 }) stock: number;
  @Column({ type: 'decimal', precision: 10, scale: 2 }) price: number;
}
