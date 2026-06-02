import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Order } from '../orders/entities/order.entity';
import { OrderItem } from '../orders/entities/order-item.entity';
import { Payment } from '../payments/entities/payment.entity';

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(Order)
    private ordersRepo: Repository<Order>,
    @InjectRepository(OrderItem)
    private itemsRepo: Repository<OrderItem>,
    @InjectRepository(Payment)
    private paymentsRepo: Repository<Payment>,
  ) {}

  async getSummary() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const [todayOrders, monthStart] = [today, new Date(today.getFullYear(), today.getMonth(), 1)];

    const todayCount = await this.ordersRepo.createQueryBuilder('o')
      .where('o.createdAt >= :start AND o.createdAt < :end', { start: today, end: tomorrow })
      .andWhere('o.status != :cancelled', { cancelled: 'cancelled' })
      .getCount();

    const todayRevenue = await this.paymentsRepo.createQueryBuilder('p')
      .where('p.paidAt >= :start AND p.paidAt < :end', { start: today, end: tomorrow })
      .select('SUM(p.amountPaid)', 'total')
      .getRawOne();

    const monthRevenue = await this.paymentsRepo.createQueryBuilder('p')
      .where('p.paidAt >= :start', { start: monthStart })
      .select('SUM(p.amountPaid)', 'total')
      .getRawOne();

    const totalOrders = await this.ordersRepo.count({ where: { status: 'delivered' } });

    const avgOrder = await this.paymentsRepo.createQueryBuilder('p')
      .select('AVG(p.amountPaid)', 'avg')
      .getRawOne();

    return {
      todayOrders: todayCount,
      todayRevenue: Number(todayRevenue?.total || 0),
      monthRevenue: Number(monthRevenue?.total || 0),
      totalDelivered: totalOrders,
      avgOrderValue: Number(avgOrder?.avg || 0),
    };
  }

  async getRevenueChart(from?: string, to?: string) {
    const query = this.paymentsRepo.createQueryBuilder('p')
      .select("DATE_TRUNC('day', p.paidAt)", 'date')
      .addSelect('SUM(p.amountPaid)', 'revenue')
      .addSelect('COUNT(*)', 'count');

    if (from) query.andWhere('p.paidAt >= :from', { from });
    if (to) query.andWhere('p.paidAt <= :to', { to });

    return query
      .groupBy("DATE_TRUNC('day', p.paidAt)")
      .orderBy("DATE_TRUNC('day', p.paidAt)", 'ASC')
      .getRawMany();
  }

  async getTopProducts(limit = 10) {
    return this.itemsRepo.createQueryBuilder('item')
      .select('item.productName', 'name')
      .addSelect('SUM(item.quantity)', 'totalQty')
      .addSelect('SUM(item.quantity * item.unitPrice)', 'totalRevenue')
      .groupBy('item.productName')
      .orderBy('totalQty', 'DESC')
      .limit(limit)
      .getRawMany();
  }

  async getByDepartment() {
    return this.itemsRepo.createQueryBuilder('item')
      .leftJoinAndSelect('item.department', 'dept')
      .select('dept.nameAr', 'departmentName')
      .addSelect('dept.color', 'color')
      .addSelect('COUNT(DISTINCT item.orderId)', 'orderCount')
      .addSelect('SUM(item.quantity)', 'itemCount')
      .groupBy('dept.nameAr')
      .addGroupBy('dept.color')
      .getRawMany();
  }

  async getPaymentMethods() {
    return this.paymentsRepo.createQueryBuilder('p')
      .select('p.paymentMethod', 'method')
      .addSelect('COUNT(*)', 'count')
      .addSelect('SUM(p.amountPaid)', 'total')
      .groupBy('p.paymentMethod')
      .getRawMany();
  }

  async getOrdersOverTime(from?: string, to?: string) {
    const query = this.ordersRepo.createQueryBuilder('o')
      .select("DATE_TRUNC('day', o.createdAt)", 'date')
      .addSelect('COUNT(*)', 'count')
      .andWhere('o.status != :cancelled', { cancelled: 'cancelled' });

    if (from) query.andWhere('o.createdAt >= :from', { from });
    if (to) query.andWhere('o.createdAt <= :to', { to });

    return query
      .groupBy("DATE_TRUNC('day', o.createdAt)")
      .orderBy("DATE_TRUNC('day', o.createdAt)", 'ASC')
      .getRawMany();
  }
}
