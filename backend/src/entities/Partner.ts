import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Food } from './Food';

@Entity()
export class Partner {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  name!: string;

  @Column()
  address!: string;

  @Column()
  taxNumber!: string;

  @Column()
  phone!: string;

  @OneToMany(() => Food, (food) => food.partner)
  foods!: Food[];
}
