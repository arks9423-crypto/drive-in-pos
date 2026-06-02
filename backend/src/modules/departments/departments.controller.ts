import { Controller, Get, Patch, Body, Param, UseGuards } from '@nestjs/common';
import { DepartmentsService } from './departments.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@Controller('departments')
export class DepartmentsController {
  constructor(private readonly deptService: DepartmentsService) {}

  @Get()
  findAll() { return this.deptService.findAll(); }

  @Get(':id')
  findOne(@Param('id') id: string) { return this.deptService.findOne(+id); }

  @UseGuards(JwtAuthGuard)
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: any) {
    return this.deptService.update(+id, dto);
  }
}
