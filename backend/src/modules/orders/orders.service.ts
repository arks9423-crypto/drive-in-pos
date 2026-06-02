import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Order } from './entities/order.entity';
import { OrderItem } from './entities/order-item.entity';
import { CreateOrderDto } from './dto/create-order.dto';
import { EventsGateway } from '../../gateway/events.gateway';

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order)
    private ordersRepo: Repository<Order>,
    @InjectRepository(OrderItem)
    private itemsRepo: Repository<OrderItem>,
    private eventsGateway: EventsGateway,
  ) {}

  async create(dto: CreateOrderDto, waiterId: number) {
    const totalAmount = dto.items.reduce((sum, item) => {
      const extrasTotal = (item.extras || []).reduce((s, e) => s + Number(e.extraPrice), 0);
      return sum + (Number(item.unitPrice) + extrasTotal) * item.quantity;
    }, 0);

    const order = this.ordersRepo.create({
      waiterId,
      carNumber: dto.carNumber,
      carColor: dto.carColor,
      carType: dto.carType,
      customerName: dto.customerName,
      notes: dto.notes,
      totalAmount,
      status: 'pending',
    });
    const savedOrder = await this.ordersRepo.save(order);

    const items = dto.items.map((item) =>
      this.itemsRepo.create({
        orderId: savedOrder.id,
        productId: item.productId,
        departmentId: item.departmentId,
        productName: item.productName,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        notes: item.notes,
        status: 'new',
        extrasJson: item.extras || [],
      }),
    );
    await this.itemsRepo.save(items);

    const fullOrder = await this.findOne(savedOrder.id);

    // Get unique department keys
    const deptKeys = [...new Set(dto.items.map((i) => {
      const deptId = i.departmentId;
      // We'll use department IDs and let the gateway handle routing
      return String(deptId);
    }))];

    this.eventsGateway.emitNewOrder(fullOrder, deptKeys);

    return fullOrder;
  }

  findAll(status?: string) {
    const query = this.ordersRepo.createQueryBuilder('o')
      .leftJoinAndSelect('o.items', 'items')
      .leftJoinAndSelect('items.department', 'dept')
      .orderBy('o.createdAt', 'DESC');

    if (status) query.where('o.status = :status', { status });
    return query.getMany();
  }

  async findOne(id: number) {
    const order = await this.ordersRepo.findOne({
      where: { id },
      relations: ['items', 'items.department'],
    });
    if (!order) throw new NotFoundException('الطلب غير موجود');
    return order;
  }

  async findByOrderNumber(orderNumber: number) {
    const order = await this.ordersRepo.findOne({
      where: { orderNumber },
      relations: ['items', 'items.department'],
    });
    if (!order) throw new NotFoundException('الطلب غير موجود');
    return order;
  }

  async getKitchenOrders(departmentId: number) {
    return this.itemsRepo.createQueryBuilder('item')
      .where('item.departmentId = :departmentId', { departmentId })
      .andWhere('item.status IN (:...statuses)', { statuses: ['new', 'preparing'] })
      .leftJoinAndSelect('item.order', 'order')
      .orderBy('item.createdAt', 'ASC')
      .getMany();
  }

  async updateItemStatus(itemId: number, status: string) {
    const item = await this.itemsRepo.findOne({
      where: { id: itemId },
      relations: ['order', 'order.items', 'department'],
    });
    if (!item) throw new NotFoundException('الصنف غير موجود');

    await this.itemsRepo.update(itemId, { status });

    // Emit item status update
    this.eventsGateway.emitItemStatusUpdated({
      orderId: item.orderId,
      orderNumber: item.order.orderNumber,
      itemId,
      status,
      departmentId: item.departmentId,
      departmentKey: item.department?.key,
    });

    // Update order status
    await this.ordersRepo.update(item.orderId, { status: 'preparing' });

    // Check if all items in the order are ready
    const allItems = await this.itemsRepo.find({ where: { orderId: item.orderId } });
    const allReady = allItems.every((i) => (i.id === itemId ? status === 'ready' : i.status === 'ready'));

    if (allReady) {
      await this.ordersRepo.update(item.orderId, { status: 'ready' });
      this.eventsGateway.emitOrderFullyReady({
        orderId: item.orderId,
        orderNumber: item.order.orderNumber,
      });
    }

    return this.itemsRepo.findOne({ where: { id: itemId } });
  }

  async getReadyOrders() {
    return this.ordersRepo.find({
      where: { status: In(['ready', 'paid']) },
      relations: ['items', 'items.department'],
      order: { updatedAt: 'ASC' },
    });
  }

  async cancel(id: number) {
    const order = await this.ordersRepo.findOne({ where: { id } });
    if (!order) throw new NotFoundException('الطلب غير موجود');
    if (['delivered', 'paid'].includes(order.status)) {
      throw new BadRequestException('لا يمكن إلغاء هذا الطلب');
    }
    await this.ordersRepo.update(id, { status: 'cancelled' });
    const updated = await this.findOne(id);
    this.eventsGateway.emitOrderCancelled({ orderId: id, orderNumber: order.orderNumber });
    return updated;
  }

  async deliver(id: number) {
    const order = await this.ordersRepo.findOne({ where: { id } });
    if (!order) throw new NotFoundException('الطلب غير موجود');
    await this.ordersRepo.update(id, { status: 'delivered' });
    const updated = await this.findOne(id);
    this.eventsGateway.emitOrderDelivered({ orderId: id, orderNumber: order.orderNumber });
    return updated;
  }
}
