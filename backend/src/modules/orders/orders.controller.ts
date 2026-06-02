import {
  Controller, Get, Post, Patch, Body, Param, Query, UseGuards,
} from '@nestjs/common';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@UseGuards(JwtAuthGuard)
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @Roles('waiter', 'admin')
  @UseGuards(RolesGuard)
  create(@Body() dto: CreateOrderDto, @CurrentUser() user: any) {
    return this.ordersService.create(dto, user.id);
  }

  @Get()
  findAll(@Query('status') status?: string) {
    return this.ordersService.findAll(status);
  }

  @Get('ready')
  getReadyOrders() {
    return this.ordersService.getReadyOrders();
  }

  @Get('kitchen/:departmentId')
  getKitchenOrders(@Param('departmentId') departmentId: string) {
    return this.ordersService.getKitchenOrders(+departmentId);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.ordersService.findOne(+id);
  }

  @Patch('items/:itemId/status')
  updateItemStatus(
    @Param('itemId') itemId: string,
    @Body('status') status: string,
  ) {
    return this.ordersService.updateItemStatus(+itemId, status);
  }

  @Patch(':id/cancel')
  cancel(@Param('id') id: string) {
    return this.ordersService.cancel(+id);
  }

  @Patch(':id/deliver')
  deliver(@Param('id') id: string) {
    return this.ordersService.deliver(+id);
  }
}
