import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from './entities/user.entity';
import { CreateUserDto } from './dto/create-user.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  async findAll() {
    return this.usersRepository.find({
      select: ['id', 'username', 'nameAr', 'nameEn', 'role', 'departmentId', 'isActive', 'lastLoginAt', 'createdAt'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: number) {
    const user = await this.usersRepository.findOne({ where: { id } });
    if (!user) throw new NotFoundException('المستخدم غير موجود');
    const { passwordHash, ...result } = user;
    return result;
  }

  async create(dto: CreateUserDto) {
    const existing = await this.usersRepository.findOne({ where: { username: dto.username } });
    if (existing) throw new ConflictException('اسم المستخدم مستخدم بالفعل');

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = this.usersRepository.create({
      username: dto.username,
      passwordHash,
      nameEn: dto.nameEn,
      nameAr: dto.nameAr,
      role: dto.role,
      departmentId: dto.departmentId || null,
    });
    const saved = await this.usersRepository.save(user);
    const { passwordHash: _, ...result } = saved;
    return result;
  }

  async update(id: number, dto: Partial<CreateUserDto>) {
    const user = await this.usersRepository.findOne({ where: { id } });
    if (!user) throw new NotFoundException('المستخدم غير موجود');

    const updates: any = {};
    if (dto.nameEn) updates.nameEn = dto.nameEn;
    if (dto.nameAr) updates.nameAr = dto.nameAr;
    if (dto.role) updates.role = dto.role;
    if (dto.departmentId !== undefined) updates.departmentId = dto.departmentId;
    if (dto.password) updates.passwordHash = await bcrypt.hash(dto.password, 10);

    await this.usersRepository.update(id, updates);
    return this.findOne(id);
  }

  async toggleActive(id: number) {
    const user = await this.usersRepository.findOne({ where: { id } });
    if (!user) throw new NotFoundException('المستخدم غير موجود');
    await this.usersRepository.update(id, { isActive: !user.isActive });
    return this.findOne(id);
  }

  async remove(id: number) {
    const user = await this.usersRepository.findOne({ where: { id } });
    if (!user) throw new NotFoundException('المستخدم غير موجود');
    await this.usersRepository.update(id, { isActive: false });
    return { message: 'تم حذف المستخدم' };
  }
}
