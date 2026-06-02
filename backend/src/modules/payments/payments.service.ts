import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Payment } from './entities/payment.entity';
import { Order } from '../orders/entities/order.entity';
import { EventsGateway } from '../../gateway/events.gateway';

@Injectable()
export class PaymentsService {
  constructor(
    @InjectRepository(Payment)
    private paymentsRepo: Repository<Payment>,
    @InjectRepository(Order)
    private ordersRepo: Repository<Order>,
    private eventsGateway: EventsGateway,
  ) {}

  async processPayment(dto: any, cashierId: number) {
    const order = await this.ordersRepo.findOne({
      where: { id: dto.orderId },
      relations: ['items'],
    });
    if (!order) throw new NotFoundException('الطلب غير موجود');
    if (order.status !== 'ready') {
      throw new BadRequestException('الطلب غير جاهز للدفع');
    }

    const invoiceNumber = `INV-${Date.now()}`;
    const changeAmount = Math.max(0, Number(dto.amountPaid) - Number(order.totalAmount));

    const payment = this.paymentsRepo.create({
      orderId: dto.orderId,
      cashierId,
      amountPaid: dto.amountPaid,
      changeAmount,
      paymentMethod: dto.paymentMethod,
      invoiceNumber,
    });
    const savedPayment = await this.paymentsRepo.save(payment);

    await this.ordersRepo.update(dto.orderId, { status: 'paid' });

    this.eventsGateway.emitOrderPaid({
      orderId: dto.orderId,
      orderNumber: order.orderNumber,
    });

    return { payment: savedPayment, order: { ...order, status: 'paid' } };
  }

  async getInvoice(orderId: number) {
    const order = await this.ordersRepo.findOne({
      where: { id: orderId },
      relations: ['items', 'items.department'],
    });
    if (!order) throw new NotFoundException('الطلب غير موجود');

    const payment = await this.paymentsRepo.findOne({ where: { orderId } });

    return { order, payment };
  }

  findAll() {
    return this.paymentsRepo.find({
      relations: ['order'],
      order: { paidAt: 'DESC' },
    });
  }
}
