import {
  Entity, PrimaryGeneratedColumn, Column, ManyToOne,
  OneToMany, JoinColumn, CreateDateColumn, UpdateDateColumn,
} from 'typeorm';
import { Department } from '../../departments/entities/department.entity';
import { ProductExtra } from './product-extra.entity';

@Entity('products')
export class Product {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'department_id' })
  departmentId: number;

  @ManyToOne(() => Department, { eager: true })
  @JoinColumn({ name: 'department_id' })
  department: Department;

  @Column({ name: 'name_en' })
  nameEn: string;

  @Column({ name: 'name_ar' })
  nameAr: string;

  @Column({ name: 'description_en', nullable: true })
  descriptionEn: string;

  @Column({ name: 'description_ar', nullable: true })
  descriptionAr: string;

  @Column({ type: 'numeric', precision: 10, scale: 3 })
  price: number;

  @Column({ name: 'image_url', nullable: true })
  imageUrl: string;

  @Column({ name: 'is_available', default: true })
  isAvailable: boolean;

  @Column({ name: 'sort_order', default: 0 })
  sortOrder: number;

  @OneToMany(() => ProductExtra, (extra) => extra.product, { eager: true })
  extras: ProductExtra[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
