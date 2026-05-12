import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Partner } from './Partner';

@Entity()
export class Food {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  name!: string;

  @Column({ default: '' })
  photoUrl!: string;

  // SQLite stores numbers; using a real (float) column keeps things simple for demo prices.
  @Column('real')
  price!: number;

  @ManyToOne(() => Partner, (partner) => partner.foods, { onDelete: 'CASCADE', eager: true })
  @JoinColumn({ name: 'partnerId' })
  partner!: Partner;

  @Column()
  partnerId!: number;
}
