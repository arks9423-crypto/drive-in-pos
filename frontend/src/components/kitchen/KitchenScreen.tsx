'use client';

import { useKitchenOrders } from '@/hooks/useKitchenOrders';
import { formatTime, minutesAgo } from '@/lib/utils';
import { OrderItem } from '@/types';
import { Clock, ChefHat, CheckCircle } from 'lucide-react';

const STATUS_CONFIG = {
  new: {
    label: 'جديد',
    card: 'border-red-400 bg-red-50',
    header: 'bg-red-500 text-white',
    badge: 'bg-red-500 text-white pulse-new',
    btn: 'bg-yellow-400 hover:bg-yellow-500 text-black',
    btnLabel: 'بدء التحضير',
    nextStatus: 'preparing' as const,
  },
  preparing: {
    label: 'قيد التحضير',
    card: 'border-yellow-400 bg-yellow-50',
    header: 'bg-yellow-400 text-black',
    badge: 'bg-yellow-400 text-black',
    btn: 'bg-green-500 hover:bg-green-600 text-white',
    btnLabel: 'جاهز ✓',
    nextStatus: 'ready' as const,
  },
  ready: {
    label: 'جاهز',
    card: 'border-green-400 bg-green-50',
    header: 'bg-green-500 text-white',
    badge: 'bg-green-500 text-white',
    btn: null,
    btnLabel: '',
    nextStatus: null,
  },
};

export default function KitchenScreen({
  departmentId,
  departmentName,
  departmentColor,
}: {
  departmentId: number;
  departmentName: string;
  departmentColor: string;
}) {
  const { orderGroups, isLoading, updateItemStatus } = useKitchenOrders(departmentId);

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col kitchen-display">
      {/* Header */}
      <div
        className="text-white px-6 py-4 flex items-center justify-between shadow-md no-print"
        style={{ backgroundColor: departmentColor }}
      >
        <div className="flex items-center gap-3">
          <ChefHat size={28} />
          <div>
            <h1 className="text-2xl font-bold">{departmentName}</h1>
            <p className="text-sm opacity-80">شاشة المطبخ</p>
          </div>
        </div>
        <div className="text-left">
          <div className="text-3xl font-bold">{orderGroups.length}</div>
          <div className="text-sm opacity-80">طلب نشط</div>
        </div>
      </div>

      {/* Orders Grid */}
      <div className="flex-1 overflow-y-auto p-4 bg-gray-100">
        {orderGroups.length === 0 ? (
          <div className="h-full flex items-center justify-center">
            <div className="text-center text-gray-400">
              <CheckCircle size={64} className="mx-auto mb-4 opacity-30" />
              <p className="text-2xl font-bold">لا توجد طلبات</p>
              <p className="text-lg mt-1">في انتظار طلبات جديدة...</p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {orderGroups.map((group) => {
              // Determine worst status (new > preparing > ready)
              const hasNew = group.items.some((i) => i.status === 'new');
              const hasPreparing = group.items.some((i) => i.status === 'preparing');
              const groupStatus = hasNew ? 'new' : hasPreparing ? 'preparing' : 'ready';
              const config = STATUS_CONFIG[groupStatus];
              const elapsed = minutesAgo(group.createdAt);

              return (
                <div
                  key={group.orderId}
                  className={`rounded-2xl border-2 overflow-hidden shadow-md ${config.card} ${
                    groupStatus === 'new' ? 'pulse-new' : ''
                  }`}
                >
                  {/* Card Header */}
                  <div className={`px-4 py-3 ${config.header}`}>
                    <div className="flex items-center justify-between">
                      <span className="text-2xl font-black">#{group.orderNumber}</span>
                      <span className={`px-3 py-1 rounded-full text-sm font-bold ${config.badge}`}>
                        {config.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-sm opacity-80">
                      <span className="flex items-center gap-1">
                        🚗 {group.carNumber}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock size={14} />
                        {elapsed} دقيقة
                      </span>
                    </div>
                  </div>

                  {/* Items */}
                  <div className="p-3 space-y-2">
                    {group.items.map((item) => (
                      <ItemRow
                        key={item.id}
                        item={item}
                        onUpdate={updateItemStatus}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function ItemRow({
  item,
  onUpdate,
}: {
  item: OrderItem;
  onUpdate: (id: number, status: string) => void;
}) {
  const config = STATUS_CONFIG[item.status];

  return (
    <div className="bg-white rounded-xl p-3 shadow-sm border border-gray-100">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-lg font-bold text-gray-900 line-clamp-1">{item.productName}</span>
            <span className="bg-gray-100 text-gray-700 text-sm font-bold px-2 py-0.5 rounded-full whitespace-nowrap">
              ×{item.quantity}
            </span>
          </div>
          {item.extrasJson && item.extrasJson.length > 0 && (
            <div className="mt-1 flex flex-wrap gap-1">
              {item.extrasJson.map((e: any, idx: number) => (
                <span key={idx} className="text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full">
                  +{e.extraNameAr}
                </span>
              ))}
            </div>
          )}
          {item.notes && (
            <p className="text-xs text-orange-600 mt-1 italic">📝 {item.notes}</p>
          )}
        </div>
        <span className={`px-2 py-1 rounded-lg text-xs font-bold ${config.badge} whitespace-nowrap`}>
          {config.label}
        </span>
      </div>

      {/* Action Buttons */}
      {config.btn && config.nextStatus && (
        <button
          onClick={() => onUpdate(item.id, config.nextStatus!)}
          className={`w-full mt-2 py-2.5 rounded-xl font-bold text-base transition-all active:scale-95 ${config.btn}`}
        >
          {config.btnLabel}
        </button>
      )}
    </div>
  );
}
