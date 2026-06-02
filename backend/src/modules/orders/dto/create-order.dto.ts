import { IsString, IsOptional, IsArray, ValidateNested, IsNumber, IsPositive, Min } from 'class-validator';
import { Type } from 'class-transformer';

class OrderItemExtraDto {
  @IsNumber()
  extraId: number;

  @IsString()
  extraNameAr: string;

  @IsString()
  extraNameEn: string;

  @IsNumber()
  extraPrice: number;
}

class OrderItemDto {
  @IsNumber()
  productId: number;

  @IsNumber()
  departmentId: number;

  @IsString()
  productName: string;

  @IsNumber()
  @IsPositive()
  quantity: number;

  @IsNumber()
  unitPrice: number;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsArray()
  extras?: OrderItemExtraDto[];
}

export class CreateOrderDto {
  @IsString()
  carNumber: string;

  @IsOptional()
  @IsString()
  carColor?: string;

  @IsOptional()
  @IsString()
  carType?: string;

  @IsOptional()
  @IsString()
  customerName?: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items: OrderItemDto[];
}
