import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from './entities/product.entity';
import { ProductExtra } from './entities/product-extra.entity';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private productsRepo: Repository<Product>,
    @InjectRepository(ProductExtra)
    private extrasRepo: Repository<ProductExtra>,
  ) {}

  findAll(departmentId?: number) {
    const query = this.productsRepo.createQueryBuilder('p')
      .leftJoinAndSelect('p.department', 'dept')
      .leftJoinAndSelect('p.extras', 'extras', 'extras.isAvailable = true')
      .orderBy('p.sortOrder', 'ASC');

    if (departmentId) query.where('p.departmentId = :departmentId', { departmentId });
    return query.getMany();
  }

  async findOne(id: number) {
    const product = await this.productsRepo.findOne({ where: { id } });
    if (!product) throw new NotFoundException('المنتج غير موجود');
    return product;
  }

  async create(dto: any) {
    const product = this.productsRepo.create({
      departmentId: dto.departmentId,
      nameEn: dto.nameEn,
      nameAr: dto.nameAr,
      descriptionEn: dto.descriptionEn,
      descriptionAr: dto.descriptionAr,
      price: dto.price,
      imageUrl: dto.imageUrl,
      isAvailable: dto.isAvailable !== undefined ? dto.isAvailable : true,
      sortOrder: dto.sortOrder || 0,
    });
    return this.productsRepo.save(product);
  }

  async update(id: number, dto: any) {
    const product = await this.productsRepo.findOne({ where: { id } });
    if (!product) throw new NotFoundException('المنتج غير موجود');
    await this.productsRepo.update(id, dto);
    return this.findOne(id);
  }

  async toggleAvailable(id: number) {
    const product = await this.productsRepo.findOne({ where: { id } });
    if (!product) throw new NotFoundException('المنتج غير موجود');
    await this.productsRepo.update(id, { isAvailable: !product.isAvailable });
    return this.findOne(id);
  }

  async remove(id: number) {
    const product = await this.productsRepo.findOne({ where: { id } });
    if (!product) throw new NotFoundException('المنتج غير موجود');
    await this.productsRepo.remove(product);
    return { message: 'تم حذف المنتج' };
  }

  getExtras(productId: number) {
    return this.extrasRepo.find({ where: { productId }, order: { sortOrder: 'ASC' } });
  }

  async createExtra(productId: number, dto: any) {
    const extra = this.extrasRepo.create({ ...dto, productId });
    return this.extrasRepo.save(extra);
  }

  async updateExtra(extraId: number, dto: any) {
    await this.extrasRepo.update(extraId, dto);
    return this.extrasRepo.findOne({ where: { id: extraId } });
  }

  async removeExtra(extraId: number) {
    const extra = await this.extrasRepo.findOne({ where: { id: extraId } });
    if (!extra) throw new NotFoundException('الإضافة غير موجودة');
    await this.extrasRepo.remove(extra);
    return { message: 'تم حذف الإضافة' };
  }
}
