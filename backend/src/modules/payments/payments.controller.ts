import { Controller, Get, Post, Body, Param, UseGuards } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@UseGuards(JwtAuthGuard)
@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post()
  @UseGuards(RolesGuard)
  @Roles('cashier', 'admin')
  processPayment(@Body() dto: any, @CurrentUser() user: any) {
    return this.paymentsService.processPayment(dto, user.id);
  }

  @Get(':orderId/invoice')
  getInvoice(@Param('orderId') orderId: string) {
    return this.paymentsService.getInvoice(+orderId);
  }

  @UseGuards(RolesGuard)
  @Roles('admin')
  @Get()
  findAll() { return this.paymentsService.findAll(); }
}
