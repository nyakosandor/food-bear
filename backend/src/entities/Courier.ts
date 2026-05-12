import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Order } from './Order';

@Entity()
export class Courier {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  name!: string;

  @Column({ type: 'int', default: 1 })
  capacity!: number;

  @Column({ default: false })
  isBusy!: boolean;

  @OneToMany(() => Order, (order) => order.courier)
  orders!: Order[];
}
