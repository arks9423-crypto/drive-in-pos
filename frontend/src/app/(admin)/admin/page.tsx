'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { formatPrice } from '@/lib/utils';
import {
  ShoppingBag, DollarSign, TrendingUp, Award, Clock, Star
} from 'lucide-react';
import Card from '@/components/ui/Card';

export default function AdminDashboardPage() {
  const { data: summary } = useQuery({
    queryKey: ['report-summary'],
    queryFn: () => api.get('/reports/summary').then((r) => r.data),
    refetchInterval: 60_000,
  });

  const { data: topProducts } = useQuery({
    queryKey: ['top-products'],
    queryFn: () => api.get('/reports/top-products', { params: { limit: 5 } }).then((r) => r.data),
  });

  const stats = [
    {
      label: 'طلبات اليوم',
      value: summary?.todayOrders ?? '—',
      icon: ShoppingBag,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
    },
    {
      label: 'مبيعات اليوم',
      value: summary?.todayRevenue != null ? formatPrice(summary.todayRevenue) : '—',
      icon: DollarSign,
      color: 'text-green-600',
      bg: 'bg-green-50',
    },
    {
      label: 'مبيعات الشهر',
      value: summary?.monthRevenue != null ? formatPrice(summary.monthRevenue) : '—',
      icon: TrendingUp,
      color: 'text-purple-600',
      bg: 'bg-purple-50',
    },
    {
      label: 'متوسط الطلب',
      value: summary?.avgOrderValue != null ? formatPrice(summary.avgOrderValue) : '—',
      icon: Award,
      color: 'text-orange-600',
      bg: 'bg-orange-50',
    },
    {
      label: 'إجمالي المكتملة',
      value: summary?.totalDelivered ?? '—',
      icon: Star,
      color: 'text-yellow-600',
      bg: 'bg-yellow-50',
    },
  ];

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">لوحة التحكم</h1>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
        {stats.map((stat) => (
          <Card key={stat.label} className="text-center">
            <div className={`w-12 h-12 ${stat.bg} rounded-xl flex items-center justify-center mx-auto mb-3`}>
              <stat.icon size={24} className={stat.color} />
            </div>
            <p className="text-2xl font-black text-gray-900">{stat.value}</p>
            <p className="text-xs text-gray-500 mt-1">{stat.label}</p>
          </Card>
        ))}
      </div>

      {/* Top Products */}
      {topProducts && topProducts.length > 0 && (
        <Card className="max-w-xl">
          <h2 className="font-bold text-lg mb-4 flex items-center gap-2">
            <Star size={20} className="text-yellow-500" />
            أكثر المنتجات مبيعاً
          </h2>
          <div className="space-y-3">
            {topProducts.map((p: any, idx: number) => (
              <div key={p.name} className="flex items-center gap-3">
                <span className="w-7 h-7 bg-gray-100 rounded-full flex items-center justify-center text-sm font-bold text-gray-600">
                  {idx + 1}
                </span>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-sm">{p.name}</span>
                    <span className="text-sm text-gray-500">{p.totalQty} وحدة</span>
                  </div>
                  <div className="mt-1 bg-gray-100 rounded-full h-1.5">
                    <div
                      className="bg-orange-500 h-1.5 rounded-full"
                      style={{
                        width: `${Math.min(100, (p.totalQty / (topProducts[0]?.totalQty || 1)) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
