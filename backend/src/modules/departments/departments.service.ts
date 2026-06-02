import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Department } from './entities/department.entity';

@Injectable()
export class DepartmentsService {
  constructor(
    @InjectRepository(Department)
    private repo: Repository<Department>,
  ) {}

  findAll() {
    return this.repo.find({ order: { id: 'ASC' } });
  }

  async findOne(id: number) {
    const dept = await this.repo.findOne({ where: { id } });
    if (!dept) throw new NotFoundException('القسم غير موجود');
    return dept;
  }

  async findByKey(key: string) {
    const dept = await this.repo.findOne({ where: { key } });
    if (!dept) throw new NotFoundException('القسم غير موجود');
    return dept;
  }

  async update(id: number, dto: { nameAr?: string; nameEn?: string; color?: string }) {
    const dept = await this.repo.findOne({ where: { id } });
    if (!dept) throw new NotFoundException('القسم غير موجود');
    await this.repo.update(id, dto);
    return this.findOne(id);
  }
}
