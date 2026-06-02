import {
  Entity, PrimaryGeneratedColumn, Column, ManyToOne,
  OneToMany, JoinColumn, CreateDateColumn, UpdateDateColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { OrderItem } from './order-item.entity';
import { Payment } from '../../payments/entities/payment.entity';

@Entity('orders')
export class Order {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'order_number', unique: true, generated: 'increment' })
  orderNumber: number;

  @Column({ name: 'waiter_id', nullable: true })
  waiterId: number;

  @ManyToOne(() => User, { nullable: true, eager: false })
  @JoinColumn({ name: 'waiter_id' })
  waiter: User;

  @Column({ name: 'car_number', nullable: true })
  carNumber: string;

  @Column({ name: 'car_color', nullable: true })
  carColor: string;

  @Column({ name: 'car_type', nullable: true })
  carType: string;

  @Column({ name: 'customer_name', nullable: true })
  customerName: string;

  @Column({ nullable: true })
  notes: string;

  @Column({ default: 'pending' })
  status: string;

  @Column({ name: 'total_amount', type: 'numeric', precision: 10, scale: 3, default: 0 })
  totalAmount: number;

  @OneToMany(() => OrderItem, (item) => item.order, { eager: true, cascade: true })
  items: OrderItem[];

  @OneToMany(() => Payment, (payment) => payment.order)
  payments: Payment[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
