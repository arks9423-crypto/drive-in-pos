import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ReportsService } from './reports.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin')
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('summary')
  getSummary() { return this.reportsService.getSummary(); }

  @Get('revenue')
  getRevenue(@Query('from') from?: string, @Query('to') to?: string) {
    return this.reportsService.getRevenueChart(from, to);
  }

  @Get('orders-over-time')
  getOrdersOverTime(@Query('from') from?: string, @Query('to') to?: string) {
    return this.reportsService.getOrdersOverTime(from, to);
  }

  @Get('top-products')
  getTopProducts(@Query('limit') limit?: string) {
    return this.reportsService.getTopProducts(limit ? +limit : 10);
  }

  @Get('by-department')
  getByDepartment() { return this.reportsService.getByDepartment(); }

  @Get('payment-methods')
  getPaymentMethods() { return this.reportsService.getPaymentMethods(); }
}
