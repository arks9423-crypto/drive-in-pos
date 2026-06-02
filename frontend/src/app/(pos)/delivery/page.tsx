'use client';

import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Order } from '@/types';
import { getSocket } from '@/lib/socket';
import { formatPrice, formatTime } from '@/lib/utils';
import Button from '@/components/ui/Button';
import { Truck, Car, Package, Check } from 'lucide-react';

export default function DeliveryPage() {
  const queryClient = useQueryClient();
  const [delivering, setDelivering] = useState<number | null>(null);

  const { data: orders = [] } = useQuery<Order[]>({
    queryKey: ['delivery-orders'],
    queryFn: () =>
      api.get('/orders', { params: { status: 'paid' } })
        .then((r) => r.data)
        .then((all: Order[]) => all.filter((o) => o.status === 'paid')),
    refetchInterval: 15_000,
  });

  useEffect(() => {
    const socket = getSocket();
    const refresh = () => queryClient.invalidateQueries({ queryKey: ['delivery-orders'] });
    socket.on('order_paid', refresh);
    socket.on('order_delivered', refresh);
    return () => {
      socket.off('order_paid', refresh);
      socket.off('order_delivered', refresh);
    };
  }, [queryClient]);

  const handleDeliver = async (orderId: number) => {
    setDelivering(orderId);
    try {
      await api.patch(`/orders/${orderId}/deliver`);
      queryClient.invalidateQueries({ queryKey: ['delivery-orders'] });
    } catch (err: any) {
      alert(err.response?.data?.message || 'حدث خطأ');
    } finally {
      setDelivering(null);
    }
  };

  return (
    <div className="h-full flex flex-col">
      <div className="bg-indigo-700 text-white px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Truck size={26} />
          <div>
            <h1 className="text-xl font-bold">شاشة التسليم</h1>
            <p className="text-sm opacity-80">الطلبات الجاهزة للتسليم</p>
          </div>
        </div>
        <div className="text-2xl font-bold bg-white/20 px-4 py-2 rounded-xl">
          {orders.length} طلب
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 bg-gray-100">
        {orders.length === 0 ? (
          <div className="h-full flex items-center justify-center text-gray-400 text-center">
            <div>
              <Package size={64} className="mx-auto mb-4 opacity-20" />
              <p className="text-xl font-bold">لا توجد طلبات للتسليم</p>
              <p className="mt-1 text-sm">سيظهر الطلب هنا بعد إتمام الدفع</p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {orders.map((order) => (
              <div
                key={order.id}
                className="bg-white rounded-2xl border-2 border-indigo-300 overflow-hidden shadow-md"
              >
                {/* Header */}
                <div className="bg-indigo-600 text-white p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-3xl font-black">#{order.orderNumber}</span>
                    <div className="bg-white/20 px-3 py-1 rounded-full text-sm font-bold">
                      مدفوع ✓
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-lg">
                    <Car size={20} />
                    <span className="font-bold">{order.carNumber}</span>
                    {order.carColor && <span className="text-sm opacity-80">({order.carColor})</span>}
                  </div>
                  {order.carType && (
                    <p className="text-sm opacity-70 mt-1">{order.carType}</p>
                  )}
                  {order.customerName && (
                    <p className="text-sm mt-1">👤 {order.customerName}</p>
                  )}
                </div>

                {/* Items */}
                <div className="p-4">
                  <div className="space-y-2 mb-3">
                    {order.items.map((item) => (
                      <div key={item.id} className="flex justify-between text-sm">
                        <span className="font-medium">{item.productName}</span>
                        <span className="bg-gray-100 px-2 py-0.5 rounded-full text-xs font-bold">
                          ×{item.quantity}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-between font-bold text-sm border-t pt-2">
                    <span>الإجمالي:</span>
                    <span className="text-orange-600">{formatPrice(order.totalAmount)}</span>
                  </div>
                </div>

                {/* Deliver Button */}
                <div className="px-4 pb-4">
                  <Button
                    className="w-full"
                    size="lg"
                    variant="success"
                    loading={delivering === order.id}
                    onClick={() => handleDeliver(order.id)}
                  >
                    <Check size={20} className="ml-2" />
                    تم التسليم
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
