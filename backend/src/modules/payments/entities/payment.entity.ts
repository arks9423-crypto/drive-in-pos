import {
  Entity, PrimaryGeneratedColumn, Column, ManyToOne,
  JoinColumn, CreateDateColumn,
} from 'typeorm';
import { Order } from '../../orders/entities/order.entity';
import { User } from '../../users/entities/user.entity';

@Entity('payments')
export class Payment {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'order_id', unique: true })
  orderId: number;

  @ManyToOne(() => Order, { eager: false })
  @JoinColumn({ name: 'order_id' })
  order: Order;

  @Column({ name: 'cashier_id', nullable: true })
  cashierId: number;

  @ManyToOne(() => User, { nullable: true, eager: false })
  @JoinColumn({ name: 'cashier_id' })
  cashier: User;

  @Column({ name: 'amount_paid', type: 'numeric', precision: 10, scale: 3 })
  amountPaid: number;

  @Column({ name: 'change_amount', type: 'numeric', precision: 10, scale: 3, default: 0 })
  changeAmount: number;

  @Column({ name: 'payment_method' })
  paymentMethod: string;

  @Column({ name: 'invoice_number', unique: true, nullable: true })
  invoiceNumber: string;

  @CreateDateColumn({ name: 'paid_at' })
  paidAt: Date;
}
