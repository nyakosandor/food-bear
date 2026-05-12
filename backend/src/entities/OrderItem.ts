import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Food } from './Food';
import { Order } from './Order';

@Entity()
export class OrderItem {
  @PrimaryGeneratedColumn()
  id!: number;

  @ManyToOne(() => Order, (order) => order.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'orderId' })
  order!: Order;

  @Column()
  orderId!: number;

  @ManyToOne(() => Food, { eager: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'foodId' })
  food!: Food;

  @Column()
  foodId!: number;

  @Column({ type: 'int' })
  quantity!: number;

  // Snapshot of food.price at the time the order is created so historical revenue stays correct.
  @Column('real')
  unitPrice!: number;
}
