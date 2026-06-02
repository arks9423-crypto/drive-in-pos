'use client';

import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Order, Payment, PaymentMethod, PAYMENT_METHOD_LABEL } from '@/types';
import { getSocket } from '@/lib/socket';
import { formatPrice, formatTime } from '@/lib/utils';
import { printInvoice } from '@/lib/print';
import { useSoundNotification } from '@/hooks/useSoundNotification';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import { CreditCard, DollarSign, Car, Printer, Check } from 'lucide-react';

const PAYMENT_ICONS: Record<PaymentMethod, string> = {
  cash: '💵',
  card: '💳',
  apple_pay: '',
  google_pay: 'G',
};

export default function CashierPage() {
  const queryClient = useQueryClient();
  const { playOrderReady } = useSoundNotification();
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [amountPaid, setAmountPaid] = useState('');
  const [processing, setProcessing] = useState(false);
  const [successData, setSuccessData] = useState<{ order: Order; payment: Payment } | null>(null);

  const { data: orders = [] } = useQuery<Order[]>({
    queryKey: ['cashier-orders'],
    queryFn: () => api.get('/orders/ready').then((r) => r.data),
    refetchInterval: 15_000,
  });

  useEffect(() => {
    const socket = getSocket();
    const refresh = () => {
      queryClient.invalidateQueries({ queryKey: ['cashier-orders'] });
      playOrderReady();
    };
    socket.on('order_fully_ready', refresh);
    socket.on('order_paid', () => queryClient.invalidateQueries({ queryKey: ['cashier-orders'] }));
    return () => {
      socket.off('order_fully_ready', refresh);
    };
  }, [queryClient, playOrderReady]);

  const readyOrders = orders.filter((o) => o.status === 'ready');
  const paidOrders = orders.filter((o) => o.status === 'paid');

  const handleSelectOrder = (order: Order) => {
    setSelectedOrder(order);
    setAmountPaid(String(Number(order.totalAmount)));
    setPaymentMethod('cash');
  };

  const handleProcessPayment = async () => {
    if (!selectedOrder) return;
    setProcessing(true);
    try {
      const res = await api.post('/payments', {
        orderId: selectedOrder.id,
        paymentMethod,
        amountPaid: Number(amountPaid),
      });
      queryClient.invalidateQueries({ queryKey: ['cashier-orders'] });
      setSuccessData({ order: res.data.order, payment: res.data.payment });
      setSelectedOrder(null);
    } catch (err: any) {
      alert(err.response?.data?.message || 'فشل معالجة الدفع');
    } finally {
      setProcessing(false);
    }
  };

  const change = selectedOrder
    ? Math.max(0, Number(amountPaid) - Number(selectedOrder.totalAmount))
    : 0;

  return (
    <div className="h-full flex gap-0 overflow-hidden">
      {/* Left: Orders List */}
      <div className="w-full lg:w-96 bg-white border-l flex flex-col overflow-hidden shadow-lg">
        <div className="p-4 border-b bg-gray-50">
          <h2 className="font-bold text-lg flex items-center gap-2">
            <CreditCard size={20} />
            طلبات الكاشير
          </h2>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-3">
          {readyOrders.length === 0 && paidOrders.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <Check size={40} className="mx-auto mb-3 opacity-30" />
              <p>لا توجد طلبات جاهزة</p>
            </div>
          ) : null}

          {readyOrders.length > 0 && (
            <div>
              <p className="text-xs font-bold text-gray-500 uppercase mb-2 px-1">جاهز للدفع</p>
              {readyOrders.map((order) => (
                <OrderListItem
                  key={order.id}
                  order={order}
                  isSelected={selectedOrder?.id === order.id}
                  onClick={() => handleSelectOrder(order)}
                  statusClass="border-green-300 bg-green-50"
                />
              ))}
            </div>
          )}

          {paidOrders.length > 0 && (
            <div>
              <p className="text-xs font-bold text-gray-500 uppercase mb-2 px-1 mt-4">مدفوع</p>
              {paidOrders.map((order) => (
                <OrderListItem
                  key={order.id}
                  order={order}
                  isSelected={false}
                  onClick={() => {}}
                  statusClass="border-blue-200 bg-blue-50 opacity-60"
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right: Payment Panel */}
      <div className="flex-1 flex flex-col bg-gray-50 overflow-hidden hidden lg:flex">
        {!selectedOrder ? (
          <div className="flex-1 flex items-center justify-center text-gray-300 text-center">
            <div>
              <CreditCard size={80} className="mx-auto mb-4 opacity-20" />
              <p className="text-xl font-bold">اختر طلباً للدفع</p>
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-6">
            <h2 className="text-2xl font-bold mb-4">طلب رقم #{selectedOrder.orderNumber}</h2>

            {/* Order summary */}
            <div className="bg-white rounded-2xl shadow-sm border p-4 mb-4">
              <div className="flex gap-4 text-sm text-gray-600 mb-3">
                <span className="flex items-center gap-1"><Car size={14} />{selectedOrder.carNumber}</span>
                {selectedOrder.customerName && <span>👤 {selectedOrder.customerName}</span>}
              </div>
              <div className="space-y-2">
                {selectedOrder.items.map((item) => (
                  <div key={item.id} className="flex justify-between text-sm">
                    <span>{item.productName} × {item.quantity}</span>
                    <span className="font-medium">{formatPrice(Number(item.unitPrice) * item.quantity)}</span>
                  </div>
                ))}
              </div>
              <div className="border-t mt-3 pt-3 flex justify-between font-bold text-lg">
                <span>الإجمالي</span>
                <span className="text-orange-600">{formatPrice(selectedOrder.totalAmount)}</span>
              </div>
            </div>

            {/* Payment Method */}
            <div className="bg-white rounded-2xl shadow-sm border p-4 mb-4">
              <h3 className="font-bold mb-3">طريقة الدفع</h3>
              <div className="grid grid-cols-2 gap-2">
                {(['cash', 'card', 'apple_pay', 'google_pay'] as PaymentMethod[]).map((method) => (
                  <button
                    key={method}
                    onClick={() => setPaymentMethod(method)}
                    className={`flex items-center gap-2 p-3 rounded-xl border-2 font-semibold transition-all ${
                      paymentMethod === method
                        ? 'border-orange-500 bg-orange-50 text-orange-700'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <span className="text-xl">{PAYMENT_ICONS[method]}</span>
                    <span>{PAYMENT_METHOD_LABEL[method]}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Amount */}
            {paymentMethod === 'cash' && (
              <div className="bg-white rounded-2xl shadow-sm border p-4 mb-4">
                <h3 className="font-bold mb-3">المبلغ المستلم</h3>
                <input
                  type="number"
                  value={amountPaid}
                  onChange={(e) => setAmountPaid(e.target.value)}
                  className="w-full text-3xl font-bold text-center border-2 border-gray-200 rounded-xl p-4 focus:border-orange-400 focus:outline-none"
                  min={Number(selectedOrder.totalAmount)}
                  step="0.5"
                />
                {change > 0 && (
                  <div className="mt-3 bg-green-50 border border-green-200 rounded-xl p-3 text-center">
                    <p className="text-sm text-green-600">الباقي</p>
                    <p className="text-2xl font-bold text-green-700">{formatPrice(change)}</p>
                  </div>
                )}
              </div>
            )}

            <div className="flex gap-3">
              <Button variant="secondary" className="flex-1" onClick={() => setSelectedOrder(null)}>
                إلغاء
              </Button>
              <Button
                className="flex-2 flex-grow-[2]"
                size="lg"
                loading={processing}
                onClick={handleProcessPayment}
                disabled={paymentMethod === 'cash' && Number(amountPaid) < Number(selectedOrder.totalAmount)}
              >
                <DollarSign size={20} className="ml-1" />
                تأكيد الدفع
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Success Modal */}
      <Modal open={!!successData} onClose={() => setSuccessData(null)} size="md">
        {successData && (
          <div className="text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Check className="text-green-500" size={32} />
            </div>
            <h3 className="text-xl font-bold mb-1">تم الدفع بنجاح!</h3>
            <p className="text-gray-600 mb-1">طلب رقم #{successData.order.orderNumber}</p>
            <p className="text-2xl font-bold text-orange-600 mb-4">
              {formatPrice(successData.payment.amountPaid)}
            </p>
            {Number(successData.payment.changeAmount) > 0 && (
              <div className="bg-green-50 rounded-xl p-3 mb-4">
                <p className="text-green-700 font-bold text-lg">
                  الباقي: {formatPrice(successData.payment.changeAmount)}
                </p>
              </div>
            )}
            <Button
              variant="secondary"
              className="w-full gap-2"
              onClick={() => {
                printInvoice(successData.order, successData.payment);
                setSuccessData(null);
              }}
            >
              <Printer size={18} />
              طباعة الفاتورة
            </Button>
            <Button className="w-full mt-2" onClick={() => setSuccessData(null)}>
              إغلاق
            </Button>
          </div>
        )}
      </Modal>
    </div>
  );
}

function OrderListItem({
  order,
  isSelected,
  onClick,
  statusClass,
}: {
  order: Order;
  isSelected: boolean;
  onClick: () => void;
  statusClass: string;
}) {
  return (
    <div
      onClick={onClick}
      className={`rounded-xl border-2 p-3 cursor-pointer transition-all mb-2 ${
        isSelected ? 'border-orange-400 bg-orange-50 shadow-md' : statusClass + ' hover:shadow-sm'
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="text-xl font-black">#{order.orderNumber}</span>
        <span className="font-bold text-orange-600">{formatPrice(order.totalAmount)}</span>
      </div>
      <div className="flex items-center gap-2 text-sm text-gray-600 mt-1">
        <Car size={14} />
        <span>{order.carNumber}</span>
        <span>•</span>
        <span>{order.items.length} صنف</span>
      </div>
    </div>
  );
}
