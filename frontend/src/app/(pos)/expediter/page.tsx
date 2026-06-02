'use client';

import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Order, OrderItem } from '@/types';
import { getSocket } from '@/lib/socket';
import { formatTime, minutesAgo } from '@/lib/utils';
import { Activity, Clock, Car } from 'lucide-react';

const DEPT_NAMES: Record<number, { name: string; color: string }> = {
  1: { name: 'ساندويشات', color: '#F59E0B' },
  2: { name: 'بيتزا', color: '#EF4444' },
  3: { name: 'مشويات', color: '#10B981' },
};

const STATUS_LABEL: Record<string, string> = {
  new: 'جديد',
  preparing: 'قيد التحضير',
  ready: 'جاهز ✓',
  pending: 'معلق',
  paid: 'مدفوع',
  delivered: 'تم التسليم',
  cancelled: 'ملغي',
};

export default function ExpediterPage() {
  const queryClient = useQueryClient();

  const { data: orders = [], isLoading } = useQuery<Order[]>({
    queryKey: ['expediter-orders'],
    queryFn: () =>
      api.get('/orders', { params: { status: 'pending' } })
        .then((r) => r.data)
        .then((allOrders: Order[]) =>
          allOrders.filter((o) =>
            ['pending', 'preparing', 'ready'].includes(o.status),
          ),
        ),
    refetchInterval: 15_000,
  });

  useEffect(() => {
    const socket = getSocket();
    const refresh = () => queryClient.invalidateQueries({ queryKey: ['expediter-orders'] });
    socket.on('new_order', refresh);
    socket.on('item_status_updated', refresh);
    socket.on('order_fully_ready', refresh);
    socket.on('order_paid', refresh);
    socket.on('order_cancelled', refresh);
    return () => {
      socket.off('new_order', refresh);
      socket.off('item_status_updated', refresh);
      socket.off('order_fully_ready', refresh);
      socket.off('order_paid', refresh);
      socket.off('order_cancelled', refresh);
    };
  }, [queryClient]);

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <div className="bg-gray-900 text-white px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Activity size={26} />
          <h1 className="text-xl font-bold">شاشة المتابعة</h1>
        </div>
        <span className="bg-orange-500 text-white text-sm font-bold px-3 py-1 rounded-full">
          {orders.length} طلب نشط
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-4 bg-gray-100">
        {orders.length === 0 ? (
          <div className="h-full flex items-center justify-center text-gray-400 text-center">
            <div>
              <Activity size={64} className="mx-auto mb-4 opacity-20" />
              <p className="text-xl font-bold">لا توجد طلبات نشطة</p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {orders.map((order) => (
              <OrderCard key={order.id} order={order} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function OrderCard({ order }: { order: Order }) {
  // Group items by department
  const deptStatus: Record<number, { items: OrderItem[]; allReady: boolean; allNew: boolean }> = {};
  order.items.forEach((item) => {
    if (!deptStatus[item.departmentId]) {
      deptStatus[item.departmentId] = { items: [], allReady: true, allNew: true };
    }
    deptStatus[item.departmentId].items.push(item);
    if (item.status !== 'ready') deptStatus[item.departmentId].allReady = false;
    if (item.status !== 'new') deptStatus[item.departmentId].allNew = false;
  });

  const allDeptsReady = Object.values(deptStatus).every((d) => d.allReady);
  const elapsed = minutesAgo(order.createdAt);

  const orderStatusColor =
    order.status === 'ready' ? 'border-green-400 bg-green-50' :
    order.status === 'preparing' ? 'border-yellow-400 bg-yellow-50' :
    'border-blue-300 bg-blue-50';

  return (
    <div className={`rounded-2xl border-2 overflow-hidden shadow-md ${orderStatusColor}`}>
      <div
        className={`px-4 py-3 flex items-center justify-between ${
          order.status === 'ready' ? 'bg-green-500 text-white' :
          order.status === 'preparing' ? 'bg-yellow-400 text-black' :
          'bg-blue-500 text-white'
        }`}
      >
        <div>
          <span className="text-2xl font-black">#{order.orderNumber}</span>
          <div className="flex items-center gap-2 text-sm opacity-90 mt-0.5">
            <Car size={14} />
            <span>{order.carNumber}</span>
          </div>
        </div>
        <div className="text-left">
          <div className={`px-3 py-1 rounded-full text-sm font-bold ${
            order.status === 'ready' ? 'bg-white text-green-600' :
            order.status === 'preparing' ? 'bg-white text-yellow-700' :
            'bg-white text-blue-600'
          }`}>
            {STATUS_LABEL[order.status]}
          </div>
          <div className="flex items-center gap-1 text-xs mt-1 opacity-80 justify-end">
            <Clock size={12} />
            {elapsed} د
          </div>
        </div>
      </div>

      <div className="p-3 space-y-2">
        {Object.entries(deptStatus).map(([deptId, deptData]) => {
          const dept = DEPT_NAMES[Number(deptId)];
          const allReady = deptData.allReady;
          const hasNew = deptData.items.some((i) => i.status === 'new');
          const hasPreparing = deptData.items.some((i) => i.status === 'preparing');

          const deptStatusStr = allReady ? 'ready' : hasPreparing ? 'preparing' : 'new';

          return (
            <div key={deptId} className="flex items-center justify-between bg-white rounded-lg p-2.5 shadow-sm">
              <div className="flex items-center gap-2">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: dept?.color || '#888' }}
                />
                <span className="text-sm font-medium">{dept?.name || `قسم ${deptId}`}</span>
                <span className="text-xs text-gray-400">({deptData.items.length} صنف)</span>
              </div>
              <span
                className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                  deptStatusStr === 'ready'
                    ? 'bg-green-100 text-green-700'
                    : deptStatusStr === 'preparing'
                    ? 'bg-yellow-100 text-yellow-700'
                    : 'bg-red-100 text-red-600'
                }`}
              >
                {STATUS_LABEL[deptStatusStr]}
              </span>
            </div>
          );
        })}

        {allDeptsReady && (
          <div className="bg-green-500 text-white text-center py-2 rounded-xl font-bold">
            🎉 جاهز للتسليم
          </div>
        )}
      </div>
    </div>
  );
}
