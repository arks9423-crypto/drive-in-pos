export type UserRole =
  | 'admin'
  | 'cashier'
  | 'waiter'
  | 'sandwiches_staff'
  | 'pizza_staff'
  | 'grills_staff';

export type OrderStatus = 'pending' | 'preparing' | 'ready' | 'paid' | 'delivered' | 'cancelled';
export type ItemStatus = 'new' | 'preparing' | 'ready';
export type PaymentMethod = 'cash' | 'card' | 'apple_pay' | 'google_pay';

export interface User {
  id: number;
  username: string;
  nameAr: string;
  nameEn: string;
  role: UserRole;
}

export interface Department {
  id: number;
  key: string;
  nameAr: string;
  nameEn: string;
  color: string;
  isActive: boolean;
}

export interface ProductExtra {
  id: number;
  productId: number;
  nameAr: string;
  nameEn: string;
  price: number;
  isAvailable: boolean;
}

export interface Product {
  id: number;
  departmentId: number;
  department: Department;
  nameAr: string;
  nameEn: string;
  descriptionAr?: string;
  descriptionEn?: string;
  price: number;
  imageUrl?: string;
  isAvailable: boolean;
  sortOrder: number;
  extras: ProductExtra[];
}

export interface OrderItem {
  id: number;
  orderId: number;
  productId: number;
  departmentId: number;
  department: Department;
  productName: string;
  quantity: number;
  unitPrice: number;
  notes?: string;
  status: ItemStatus;
  extrasJson?: SelectedExtra[];
  createdAt: string;
  updatedAt: string;
}

export interface SelectedExtra {
  extraId: number;
  extraNameAr: string;
  extraNameEn: string;
  extraPrice: number;
}

export interface Order {
  id: number;
  orderNumber: number;
  waiterId?: number;
  carNumber: string;
  carColor?: string;
  carType?: string;
  customerName?: string;
  notes?: string;
  status: OrderStatus;
  totalAmount: number;
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
}

export interface Payment {
  id: number;
  orderId: number;
  cashierId?: number;
  amountPaid: number;
  changeAmount: number;
  paymentMethod: PaymentMethod;
  invoiceNumber?: string;
  paidAt: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
  notes?: string;
  selectedExtras: SelectedExtra[];
}

// Role to page mapping
export const ROLE_HOME: Record<UserRole, string> = {
  admin: '/admin',
  cashier: '/cashier',
  waiter: '/waiter',
  sandwiches_staff: '/kitchen/sandwiches',
  pizza_staff: '/kitchen/pizza',
  grills_staff: '/kitchen/grills',
};

export const DEPT_ID: Record<string, number> = {
  sandwiches: 1,
  pizza: 2,
  grills: 3,
};

export const STATUS_LABEL: Record<ItemStatus, string> = {
  new: 'جديد',
  preparing: 'قيد التحضير',
  ready: 'جاهز',
};

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending: 'معلق',
  preparing: 'قيد التحضير',
  ready: 'جاهز',
  paid: 'مدفوع',
  delivered: 'تم التسليم',
  cancelled: 'ملغي',
};

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  cash: 'نقداً',
  card: 'بطاقة',
  apple_pay: 'Apple Pay',
  google_pay: 'Google Pay',
};
