import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { Injectable } from '@nestjs/common';

@Injectable()
@WebSocketGateway({
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
    credentials: true,
  },
  namespace: '/pos',
})
export class EventsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  constructor(private jwtService: JwtService) {}

  handleConnection(client: Socket) {
    try {
      const token =
        client.handshake.auth?.token ||
        client.handshake.headers?.authorization?.replace('Bearer ', '');

      if (!token) {
        client.disconnect();
        return;
      }

      const payload = this.jwtService.verify(token, {
        secret: process.env.JWT_SECRET || 'fallback-secret',
      });
      client.data.user = payload;
      console.log(`[WS] Connected: ${payload.username} (${payload.role})`);

      // Auto-join rooms based on role
      const roleRooms: Record<string, string[]> = {
        admin: ['expediter', 'cashier', 'delivery', 'kitchen:1', 'kitchen:2', 'kitchen:3'],
        cashier: ['cashier', 'expediter', 'delivery'],
        sandwiches_staff: ['kitchen:1'],
        pizza_staff: ['kitchen:2'],
        grills_staff: ['kitchen:3'],
        waiter: ['waiter'],
      };

      const rooms = roleRooms[payload.role] || [];
      rooms.forEach((room) => client.join(room));
    } catch (err) {
      console.log('[WS] Auth failed, disconnecting');
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    const user = client.data?.user;
    if (user) console.log(`[WS] Disconnected: ${user.username}`);
  }

  @SubscribeMessage('join_room')
  handleJoinRoom(@ConnectedSocket() client: Socket, @MessageBody() data: { room: string }) {
    client.join(data.room);
    return { joined: data.room };
  }

  @SubscribeMessage('leave_room')
  handleLeaveRoom(@ConnectedSocket() client: Socket, @MessageBody() data: { room: string }) {
    client.leave(data.room);
    return { left: data.room };
  }

  // ─── Emit helpers called by OrdersService / PaymentsService ───

  emitNewOrder(order: any, departmentIds: string[]) {
    // Emit to each kitchen department room
    departmentIds.forEach((deptId) => {
      this.server.to(`kitchen:${deptId}`).emit('new_order', {
        order,
        departmentId: deptId,
      });
    });
    // Emit to expediter
    this.server.to('expediter').emit('new_order', { order, departmentId: 'all' });
    // Emit to waiter confirmation
    this.server.to('waiter').emit('order_created', { orderNumber: order.orderNumber });
  }

  emitItemStatusUpdated(data: {
    orderId: number;
    orderNumber: number;
    itemId: number;
    status: string;
    departmentId: number;
    departmentKey: string;
  }) {
    this.server.to(`kitchen:${data.departmentId}`).emit('item_status_updated', data);
    this.server.to('expediter').emit('item_status_updated', data);
  }

  emitOrderFullyReady(data: { orderId: number; orderNumber: number }) {
    this.server.to('cashier').emit('order_fully_ready', data);
    this.server.to('delivery').emit('order_fully_ready', data);
    this.server.to('expediter').emit('order_fully_ready', data);
  }

  emitOrderPaid(data: { orderId: number; orderNumber: number }) {
    this.server.to('delivery').emit('order_paid', data);
    this.server.to('expediter').emit('order_paid', data);
    this.server.to('cashier').emit('order_paid', data);
  }

  emitOrderDelivered(data: { orderId: number; orderNumber: number }) {
    this.server.to('expediter').emit('order_delivered', data);
    this.server.to('delivery').emit('order_delivered', data);
  }

  emitOrderCancelled(data: { orderId: number; orderNumber: number }) {
    this.server.emit('order_cancelled', data);
  }
}
