'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { formatPrice } from '@/lib/utils';
import Card from '@/components/ui/Card';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import { TrendingUp, ShoppingBag, DollarSign, Clock, Star, Award } from 'lucide-react';

const DEPT_COLORS = ['#F59E0B', '#EF4444', '#10B981', '#6366F1', '#EC4899'];

export default function ReportsPage() {
  const [dateFrom, setDateFrom] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().split('T')[0];
  });
  const [dateTo, setDateTo] = useState(() => new Date().toISOString().split('T')[0]);

  const { data: summary } = useQuery({
    queryKey: ['report-summary'],
    queryFn: () => api.get('/reports/summary').then((r) => r.data),
  });

  const { data: revenueData = [] } = useQuery({
    queryKey: ['report-revenue', dateFrom, dateTo],
    queryFn: () =>
      api.get('/reports/revenue', { params: { from: dateFrom, to: dateTo } }).then((r) =>
        r.data.map((d: any) => ({
          date: new Date(d.date).toLocaleDateString('ar-OM', { month: 'short', day: 'numeric' }),
          revenue: Number(d.revenue).toFixed(3),
          count: Number(d.count),
        })),
      ),
  });

  const { data: ordersData = [] } = useQuery({
    queryKey: ['report-orders', dateFrom, dateTo],
    queryFn: () =>
      api.get('/reports/orders-over-time', { params: { from: dateFrom, to: dateTo } }).then((r) =>
        r.data.map((d: any) => ({
          date: new Date(d.date).toLocaleDateString('ar-OM', { month: 'short', day: 'numeric' }),
          count: Number(d.count),
        })),
      ),
  });

  const { data: topProducts = [] } = useQuery({
    queryKey: ['report-top-products'],
    queryFn: () =>
      api.get('/reports/top-products', { params: { limit: 8 } }).then((r) =>
        r.data.map((p: any) => ({ name: p.name, qty: Number(p.totalQty), revenue: Number(p.totalRevenue) })),
      ),
  });

  const { data: deptData = [] } = useQuery({
    queryKey: ['report-departments'],
    queryFn: () =>
      api.get('/reports/by-department').then((r) =>
        r.data.map((d: any) => ({
          name: d.departmentName,
          value: Number(d.orderCount),
          color: d.color || '#888',
        })),
      ),
  });

  const { data: paymentData = [] } = useQuery({
    queryKey: ['report-payments'],
    queryFn: () =>
      api.get('/reports/payment-methods').then((r) =>
        r.data.map((d: any) => ({
          method: d.method === 'cash' ? 'نقداً' :
                  d.method === 'card' ? 'بطاقة' :
                  d.method === 'apple_pay' ? 'Apple Pay' : 'Google Pay',
          count: Number(d.count),
          total: Number(d.total),
        })),
      ),
  });

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className="text-2xl font-bold">التقارير والتحليلات</h1>
        <div className="flex items-center gap-3">
          <div>
            <label className="block text-xs text-gray-500 mb-1">من</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">إلى</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
            />
          </div>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {[
          { label: 'طلبات اليوم', value: summary?.todayOrders, icon: ShoppingBag, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'مبيعات اليوم', value: summary?.todayRevenue != null ? formatPrice(summary.todayRevenue) : null, icon: DollarSign, color: 'text-green-600', bg: 'bg-green-50' },
          { label: 'مبيعات الشهر', value: summary?.monthRevenue != null ? formatPrice(summary.monthRevenue) : null, icon: TrendingUp, color: 'text-purple-600', bg: 'bg-purple-50' },
          { label: 'متوسط الطلب', value: summary?.avgOrderValue != null ? formatPrice(summary.avgOrderValue) : null, icon: Award, color: 'text-orange-600', bg: 'bg-orange-50' },
          { label: 'إجمالي المكتملة', value: summary?.totalDelivered, icon: Star, color: 'text-yellow-600', bg: 'bg-yellow-50' },
        ].map((stat) => (
          <Card key={stat.label} className="text-center">
            <div className={`w-10 h-10 ${stat.bg} rounded-xl flex items-center justify-center mx-auto mb-2`}>
              <stat.icon size={20} className={stat.color} />
            </div>
            <p className="text-xl font-black">{stat.value ?? '—'}</p>
            <p className="text-xs text-gray-500 mt-1">{stat.label}</p>
          </Card>
        ))}
      </div>

      {/* Revenue Chart */}
      <Card>
        <h2 className="font-bold text-lg mb-4 flex items-center gap-2">
          <TrendingUp size={20} className="text-green-600" />
          المبيعات اليومية (ر.ع)
        </h2>
        {revenueData.length > 0 ? (
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={revenueData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: any) => [formatPrice(v), 'المبيعات']} />
              <Line type="monotone" dataKey="revenue" stroke="#f97316" strokeWidth={2.5} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-40 flex items-center justify-center text-gray-400">لا توجد بيانات</div>
        )}
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Orders Chart */}
        <Card>
          <h2 className="font-bold text-lg mb-4 flex items-center gap-2">
            <ShoppingBag size={20} className="text-blue-600" />
            عدد الطلبات اليومية
          </h2>
          {ordersData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={ordersData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v: any) => [v, 'طلبات']} />
                <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-40 flex items-center justify-center text-gray-400">لا توجد بيانات</div>
          )}
        </Card>

        {/* Departments Pie */}
        <Card>
          <h2 className="font-bold text-lg mb-4 flex items-center gap-2">
            <Award size={20} className="text-purple-600" />
            الطلبات حسب القسم
          </h2>
          {deptData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={deptData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                  {deptData.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={entry.color || DEPT_COLORS[index % DEPT_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: any) => [v, 'طلب']} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-40 flex items-center justify-center text-gray-400">لا توجد بيانات</div>
          )}
        </Card>

        {/* Top Products */}
        <Card>
          <h2 className="font-bold text-lg mb-4 flex items-center gap-2">
            <Star size={20} className="text-yellow-600" />
            أكثر المنتجات مبيعاً
          </h2>
          {topProducts.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={topProducts} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} width={100} />
                <Tooltip formatter={(v: any) => [v, 'وحدة']} />
                <Bar dataKey="qty" fill="#f59e0b" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-40 flex items-center justify-center text-gray-400">لا توجد بيانات</div>
          )}
        </Card>

        {/* Payment Methods */}
        <Card>
          <h2 className="font-bold text-lg mb-4 flex items-center gap-2">
            <DollarSign size={20} className="text-green-600" />
            طرق الدفع
          </h2>
          {paymentData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={paymentData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="method" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#10b981" radius={[4, 4, 0, 0]} name="عدد المعاملات" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-40 flex items-center justify-center text-gray-400">لا توجد بيانات</div>
          )}
        </Card>
      </div>
    </div>
  );
}
