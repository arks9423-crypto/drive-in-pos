import {
  Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards,
} from '@nestjs/common';
import { ProductsService } from './products.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  findAll(@Query('departmentId') departmentId?: string) {
    return this.productsService.findAll(departmentId ? +departmentId : undefined);
  }

  @Get(':id')
  findOne(@Param('id') id: string) { return this.productsService.findOne(+id); }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @Post()
  create(@Body() dto: any) { return this.productsService.create(dto); }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: any) {
    return this.productsService.update(+id, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @Patch(':id/toggle-available')
  toggleAvailable(@Param('id') id: string) {
    return this.productsService.toggleAvailable(+id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @Delete(':id')
  remove(@Param('id') id: string) { return this.productsService.remove(+id); }

  @Get(':id/extras')
  getExtras(@Param('id') id: string) { return this.productsService.getExtras(+id); }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @Post(':id/extras')
  createExtra(@Param('id') id: string, @Body() dto: any) {
    return this.productsService.createExtra(+id, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @Patch('extras/:extraId')
  updateExtra(@Param('extraId') extraId: string, @Body() dto: any) {
    return this.productsService.updateExtra(+extraId, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @Delete('extras/:extraId')
  removeExtra(@Param('extraId') extraId: string) {
    return this.productsService.removeExtra(+extraId);
  }
}
