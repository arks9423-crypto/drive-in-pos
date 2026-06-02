'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { Product, Department, SelectedExtra, DEPT_ID } from '@/types';
import { useCartStore } from '@/store/cartStore';
import { formatPrice } from '@/lib/utils';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import Input from '@/components/ui/Input';
import Card from '@/components/ui/Card';
import {
  ShoppingCart, Plus, Minus, Trash2, Send, Car, StickyNote, CheckCircle2, X
} from 'lucide-react';
import Image from 'next/image';

// ----- Types -----
interface OrderFormData {
  carNumber: string;
  carColor: string;
  carType: string;
  customerName: string;
  notes: string;
}

// ----- ExtrasModal -----
function ExtrasModal({
  product,
  onConfirm,
  onClose,
}: {
  product: Product | null;
  onConfirm: (qty: number, extras: SelectedExtra[], notes: string) => void;
  onClose: () => void;
}) {
  const [qty, setQty] = useState(1);
  const [selectedExtras, setSelectedExtras] = useState<SelectedExtra[]>([]);
  const [notes, setNotes] = useState('');

  if (!product) return null;

  const toggleExtra = (extra: typeof product.extras[0]) => {
    const exists = selectedExtras.find((e) => e.extraId === extra.id);
    if (exists) {
      setSelectedExtras(selectedExtras.filter((e) => e.extraId !== extra.id));
    } else {
      setSelectedExtras([
        ...selectedExtras,
        {
          extraId: extra.id,
          extraNameAr: extra.nameAr,
          extraNameEn: extra.nameEn,
          extraPrice: Number(extra.price),
        },
      ]);
    }
  };

  const totalPrice =
    (Number(product.price) + selectedExtras.reduce((s, e) => s + e.extraPrice, 0)) * qty;

  return (
    <Modal open={!!product} onClose={onClose} title={product.nameAr} size="md">
      {product.descriptionAr && (
        <p className="text-gray-500 text-sm mb-4">{product.descriptionAr}</p>
      )}

      {/* Quantity */}
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-2">الكمية</label>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setQty(Math.max(1, qty - 1))}
            className="w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center"
          >
            <Minus size={16} />
          </button>
          <span className="text-2xl font-bold w-8 text-center">{qty}</span>
          <button
            onClick={() => setQty(qty + 1)}
            className="w-10 h-10 rounded-full bg-orange-100 hover:bg-orange-200 flex items-center justify-center text-orange-600"
          >
            <Plus size={16} />
          </button>
        </div>
      </div>

      {/* Extras */}
      {product.extras && product.extras.length > 0 && (
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">الإضافات</label>
          <div className="space-y-2">
            {product.extras.map((extra) => {
              const checked = selectedExtras.some((e) => e.extraId === extra.id);
              return (
                <label key={extra.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100">
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleExtra(extra)}
                      className="w-4 h-4 accent-orange-500"
                    />
                    <span className="font-medium">{extra.nameAr}</span>
                  </div>
                  {Number(extra.price) > 0 && (
                    <span className="text-green-600 font-medium">+{formatPrice(extra.price)}</span>
                  )}
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* Notes */}
      <div className="mb-5">
        <label className="block text-sm font-medium text-gray-700 mb-1">ملاحظات</label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="ملاحظات خاصة بهذا الصنف..."
          className="w-full px-3 py-2 border border-gray-300 rounded-lg resize-none h-20 focus:outline-none focus:ring-2 focus:ring-orange-400 text-sm"
        />
      </div>

      <div className="flex items-center justify-between">
        <span className="text-xl font-bold text-orange-600">{formatPrice(totalPrice)}</span>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={onClose}>إلغاء</Button>
          <Button onClick={() => { onConfirm(qty, selectedExtras, notes); onClose(); }}>
            إضافة للسلة
          </Button>
        </div>
      </div>
    </Modal>
  );
}

// ----- Main Waiter Page -----
export default function WaiterPage() {
  const [activeDeptId, setActiveDeptId] = useState<number | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [showCart, setShowCart] = useState(false);
  const [showOrderForm, setShowOrderForm] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [orderForm, setOrderForm] = useState<OrderFormData>({
    carNumber: '', carColor: '', carType: '', customerName: '', notes: '',
  });

  const { items, addItem, removeItem, updateQty, clearCart, totalAmount, totalItems } = useCartStore();

  const { data: departments } = useQuery<Department[]>({
    queryKey: ['departments'],
    queryFn: () => api.get('/departments').then((r) => r.data),
  });

  const { data: products } = useQuery<Product[]>({
    queryKey: ['products', activeDeptId],
    queryFn: () =>
      api.get('/products', { params: activeDeptId ? { departmentId: activeDeptId } : {} })
        .then((r) => r.data),
  });

  const deptColors: Record<string, string> = {
    sandwiches: 'bg-amber-500',
    pizza: 'bg-red-500',
    grills: 'bg-emerald-500',
  };

  const handleAddToCart = (product: Product, qty: number, extras: SelectedExtra[], notes: string) => {
    addItem(product, qty, extras, notes);
    setSelectedProduct(null);
  };

  const handleSubmitOrder = async () => {
    if (!orderForm.carNumber.trim()) return;
    if (items.length === 0) return;

    setSubmitting(true);
    try {
      const payload = {
        carNumber: orderForm.carNumber,
        carColor: orderForm.carColor || undefined,
        carType: orderForm.carType || undefined,
        customerName: orderForm.customerName || undefined,
        notes: orderForm.notes || undefined,
        items: items.map((cartItem) => ({
          productId: cartItem.product.id,
          departmentId: cartItem.product.departmentId,
          productName: cartItem.product.nameAr,
          quantity: cartItem.quantity,
          unitPrice: cartItem.product.price,
          notes: cartItem.notes,
          extras: cartItem.selectedExtras,
        })),
      };

      const res = await api.post('/orders', payload);
      setOrderSuccess(res.data.orderNumber);
      clearCart();
      setOrderForm({ carNumber: '', carColor: '', carType: '', customerName: '', notes: '' });
      setShowOrderForm(false);
    } catch (err: any) {
      alert(err.response?.data?.message || 'فشل إرسال الطلب');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="h-[calc(100vh-56px)] flex flex-col lg:flex-row overflow-hidden">
      {/* Products Panel */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Department Tabs */}
        <div className="bg-white border-b px-4 py-3 flex gap-2 overflow-x-auto no-scrollbar">
          <button
            onClick={() => setActiveDeptId(null)}
            className={`px-4 py-2 rounded-lg font-semibold text-sm whitespace-nowrap transition-all ${
              !activeDeptId ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            الكل
          </button>
          {departments?.map((dept) => (
            <button
              key={dept.id}
              onClick={() => setActiveDeptId(dept.id)}
              className={`px-4 py-2 rounded-lg font-semibold text-sm whitespace-nowrap transition-all ${
                activeDeptId === dept.id ? 'text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
              style={activeDeptId === dept.id ? { backgroundColor: dept.color } : {}}
            >
              {dept.nameAr}
            </button>
          ))}
        </div>

        {/* Products Grid */}
        <div className="flex-1 overflow-y-auto p-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {products?.filter((p) => p.isAvailable).map((product) => (
              <div
                key={product.id}
                onClick={() => setSelectedProduct(product)}
                className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all cursor-pointer overflow-hidden active:scale-95"
              >
                <div className="aspect-video bg-gray-100 relative overflow-hidden">
                  {product.imageUrl ? (
                    <Image
                      src={product.imageUrl}
                      alt={product.nameAr}
                      fill
                      className="object-cover"
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center text-4xl">
                      {product.department?.key === 'sandwiches' ? '🥪' :
                       product.department?.key === 'pizza' ? '🍕' : '🍖'}
                    </div>
                  )}
                  <div
                    className="absolute top-2 right-2 px-2 py-0.5 rounded-full text-xs text-white font-bold"
                    style={{ backgroundColor: product.department?.color || '#888' }}
                  >
                    {product.department?.nameAr}
                  </div>
                </div>
                <div className="p-3">
                  <h3 className="font-bold text-sm text-gray-900 line-clamp-1">{product.nameAr}</h3>
                  {product.descriptionAr && (
                    <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">{product.descriptionAr}</p>
                  )}
                  <div className="flex items-center justify-between mt-2">
                    <span className="font-bold text-orange-600">{formatPrice(product.price)}</span>
                    <div className="w-7 h-7 bg-orange-500 rounded-full flex items-center justify-center">
                      <Plus size={14} className="text-white" />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Cart - Desktop sidebar */}
      <div className="hidden lg:flex w-80 bg-white border-r flex-col shadow-xl">
        <CartPanel
          items={items}
          onRemove={removeItem}
          onUpdateQty={updateQty}
          totalAmount={totalAmount()}
          onCheckout={() => setShowOrderForm(true)}
        />
      </div>

      {/* Mobile cart button */}
      <div className="lg:hidden fixed bottom-4 left-4 z-40">
        <button
          onClick={() => setShowCart(true)}
          className="bg-orange-500 text-white w-16 h-16 rounded-full shadow-xl flex items-center justify-center relative"
        >
          <ShoppingCart size={24} />
          {totalItems() > 0 && (
            <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs w-6 h-6 rounded-full flex items-center justify-center font-bold">
              {totalItems()}
            </span>
          )}
        </button>
      </div>

      {/* Mobile Cart Modal */}
      <Modal open={showCart} onClose={() => setShowCart(false)} title="سلة الطلب" size="lg">
        <CartPanel
          items={items}
          onRemove={removeItem}
          onUpdateQty={updateQty}
          totalAmount={totalAmount()}
          onCheckout={() => { setShowCart(false); setShowOrderForm(true); }}
        />
      </Modal>

      {/* Order Form Modal */}
      <Modal open={showOrderForm} onClose={() => setShowOrderForm(false)} title="تفاصيل الطلب" size="md">
        <div className="space-y-4">
          <Input
            label="رقم السيارة *"
            value={orderForm.carNumber}
            onChange={(e) => setOrderForm({ ...orderForm, carNumber: e.target.value })}
            placeholder="مثال: ١٢٣٤ أ ب ج"
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="لون السيارة"
              value={orderForm.carColor}
              onChange={(e) => setOrderForm({ ...orderForm, carColor: e.target.value })}
              placeholder="أبيض، أسود..."
            />
            <Input
              label="نوع السيارة"
              value={orderForm.carType}
              onChange={(e) => setOrderForm({ ...orderForm, carType: e.target.value })}
              placeholder="تويوتا، هوندا..."
            />
          </div>
          <Input
            label="اسم العميل"
            value={orderForm.customerName}
            onChange={(e) => setOrderForm({ ...orderForm, customerName: e.target.value })}
            placeholder="اختياري"
          />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">ملاحظات عامة</label>
            <textarea
              value={orderForm.notes}
              onChange={(e) => setOrderForm({ ...orderForm, notes: e.target.value })}
              placeholder="أي ملاحظات للطلب..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg resize-none h-20 focus:outline-none focus:ring-2 focus:ring-orange-400 text-sm"
            />
          </div>
          <div className="bg-orange-50 rounded-lg p-3 flex justify-between items-center">
            <span className="font-semibold text-gray-700">المجموع الكلي:</span>
            <span className="text-xl font-bold text-orange-600">{formatPrice(totalAmount())}</span>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={() => setShowOrderForm(false)}>
              إلغاء
            </Button>
            <Button
              className="flex-1"
              size="lg"
              loading={submitting}
              disabled={!orderForm.carNumber.trim() || items.length === 0}
              onClick={handleSubmitOrder}
            >
              <Send size={18} className="ml-2" />
              إرسال للمطبخ
            </Button>
          </div>
        </div>
      </Modal>

      {/* Success Modal */}
      <Modal open={!!orderSuccess} onClose={() => setOrderSuccess(null)} size="sm">
        <div className="text-center py-4">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="text-green-500" size={32} />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">تم إرسال الطلب!</h3>
          <p className="text-gray-600 mb-1">رقم الطلب</p>
          <p className="text-4xl font-bold text-orange-500 mb-4">#{orderSuccess}</p>
          <p className="text-gray-500 text-sm">تم إرسال الطلب للمطبخ بنجاح</p>
          <Button className="mt-5 w-full" onClick={() => setOrderSuccess(null)}>
            طلب جديد
          </Button>
        </div>
      </Modal>

      {/* Extras Modal */}
      <ExtrasModal
        product={selectedProduct}
        onConfirm={(qty, extras, notes) => {
          if (selectedProduct) handleAddToCart(selectedProduct, qty, extras, notes);
        }}
        onClose={() => setSelectedProduct(null)}
      />
    </div>
  );
}

// ----- Cart Panel Component -----
function CartPanel({
  items,
  onRemove,
  onUpdateQty,
  totalAmount,
  onCheckout,
}: {
  items: any[];
  onRemove: (id: number) => void;
  onUpdateQty: (id: number, qty: number) => void;
  totalAmount: number;
  onCheckout: () => void;
}) {
  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b">
        <h2 className="font-bold text-lg flex items-center gap-2">
          <ShoppingCart size={20} />
          السلة
          {items.length > 0 && (
            <span className="bg-orange-500 text-white text-xs px-2 py-0.5 rounded-full">
              {items.length} صنف
            </span>
          )}
        </h2>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {items.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <ShoppingCart size={40} className="mx-auto mb-3 opacity-30" />
            <p>السلة فارغة</p>
            <p className="text-sm">اختر منتجاً من القائمة</p>
          </div>
        ) : (
          items.map((item) => (
            <div key={item.product.id} className="bg-gray-50 rounded-lg p-3">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <p className="font-semibold text-sm">{item.product.nameAr}</p>
                  <p className="text-xs text-orange-600 mt-0.5">{formatPrice(item.product.price)}</p>
                  {item.selectedExtras.length > 0 && (
                    <div className="mt-1">
                      {item.selectedExtras.map((e: any) => (
                        <p key={e.extraId} className="text-xs text-gray-500">
                          + {e.extraNameAr} ({formatPrice(e.extraPrice)})
                        </p>
                      ))}
                    </div>
                  )}
                  {item.notes && (
                    <p className="text-xs text-gray-400 mt-1 italic">"{item.notes}"</p>
                  )}
                </div>
                <button
                  onClick={() => onRemove(item.product.id)}
                  className="text-red-400 hover:text-red-600 p-1"
                >
                  <X size={14} />
                </button>
              </div>
              <div className="flex items-center justify-between mt-2">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onUpdateQty(item.product.id, item.quantity - 1)}
                    className="w-7 h-7 rounded-full bg-white border border-gray-200 flex items-center justify-center hover:bg-gray-100"
                  >
                    <Minus size={12} />
                  </button>
                  <span className="font-bold w-5 text-center">{item.quantity}</span>
                  <button
                    onClick={() => onUpdateQty(item.product.id, item.quantity + 1)}
                    className="w-7 h-7 rounded-full bg-orange-100 flex items-center justify-center hover:bg-orange-200 text-orange-600"
                  >
                    <Plus size={12} />
                  </button>
                </div>
                <span className="font-bold text-sm">
                  {formatPrice(
                    (Number(item.product.price) + item.selectedExtras.reduce((s: number, e: any) => s + e.extraPrice, 0)) * item.quantity
                  )}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      {items.length > 0 && (
        <div className="p-4 border-t bg-white">
          <div className="flex justify-between items-center mb-3">
            <span className="font-bold text-gray-700">الإجمالي:</span>
            <span className="text-xl font-bold text-orange-600">{formatPrice(totalAmount)}</span>
          </div>
          <Button className="w-full" size="lg" onClick={onCheckout}>
            <Send size={18} className="ml-2" />
            إرسال الطلب
          </Button>
        </div>
      )}
    </div>
  );
}
