import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Courier } from './Courier';
import { OrderItem } from './OrderItem';

export type OrderStatus = 'PENDING' | 'ASSIGNED' | 'DELIVERED';

@Entity('orders')
export class Order {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  customerName!: string;

  @Column()
  customerAddress!: string;

  @CreateDateColumn()
  orderedAt!: Date;

  @Column({ type: 'datetime', nullable: true })
  deliveredAt!: Date | null;

  @Column({ type: 'varchar', default: 'PENDING' })
  status!: OrderStatus;

  @ManyToOne(() => Courier, (courier) => courier.orders, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'courierId' })
  courier!: Courier | null;

  @Column({ type: 'int', nullable: true })
  courierId!: number | null;

  @OneToMany(() => OrderItem, (item) => item.order, { cascade: true, eager: true })
  items!: OrderItem[];
}
