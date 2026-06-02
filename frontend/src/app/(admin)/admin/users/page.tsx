'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { User, Department } from '@/types';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import Input from '@/components/ui/Input';
import { Plus, Pencil, ToggleLeft, ToggleRight, KeyRound } from 'lucide-react';

const ROLE_LABELS: Record<string, string> = {
  admin: 'مدير النظام',
  cashier: 'كاشير',
  waiter: 'ويتر',
  sandwiches_staff: 'موظف الساندويشات',
  pizza_staff: 'موظف البيتزا',
  grills_staff: 'موظف المشويات',
};

const ROLES = Object.entries(ROLE_LABELS).map(([value, label]) => ({ value, label }));

export default function UsersPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    username: '', password: '', nameAr: '', nameEn: '', role: 'waiter',
  });

  const { data: users = [] } = useQuery<any[]>({
    queryKey: ['users'],
    queryFn: () => api.get('/users').then((r) => r.data),
  });

  const openCreate = () => {
    setEditing(null);
    setForm({ username: '', password: '', nameAr: '', nameEn: '', role: 'waiter' });
    setShowForm(true);
  };

  const openEdit = (user: any) => {
    setEditing(user);
    setForm({ username: user.username, password: '', nameAr: user.nameAr, nameEn: user.nameEn, role: user.role });
    setShowForm(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (editing) {
        const payload: any = { nameAr: form.nameAr, nameEn: form.nameEn, role: form.role };
        if (form.password) payload.password = form.password;
        await api.patch(`/users/${editing.id}`, payload);
      } else {
        await api.post('/users', form);
      }
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setShowForm(false);
    } catch (err: any) {
      alert(err.response?.data?.message || 'حدث خطأ');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (id: number) => {
    await api.patch(`/users/${id}/toggle-active`);
    queryClient.invalidateQueries({ queryKey: ['users'] });
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">إدارة المستخدمين</h1>
        <Button onClick={openCreate} className="flex items-center gap-2">
          <Plus size={18} />
          مستخدم جديد
        </Button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="px-4 py-3 text-right text-sm font-semibold text-gray-600">المستخدم</th>
              <th className="px-4 py-3 text-right text-sm font-semibold text-gray-600">اسم المستخدم</th>
              <th className="px-4 py-3 text-right text-sm font-semibold text-gray-600">الدور</th>
              <th className="px-4 py-3 text-right text-sm font-semibold text-gray-600">الحالة</th>
              <th className="px-4 py-3 text-right text-sm font-semibold text-gray-600">إجراءات</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user: any) => (
              <tr key={user.id} className="border-b hover:bg-gray-50 transition-colors">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-orange-100 rounded-full flex items-center justify-center font-bold text-orange-600">
                      {user.nameAr[0]}
                    </div>
                    <span className="font-semibold text-sm">{user.nameAr}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-sm text-gray-600 font-mono">{user.username}</td>
                <td className="px-4 py-3">
                  <span className="px-2.5 py-1 bg-gray-100 rounded-full text-xs font-semibold text-gray-700">
                    {ROLE_LABELS[user.role] || user.role}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <button onClick={() => handleToggle(user.id)}>
                    {user.isActive ? (
                      <span className="flex items-center gap-1 text-green-600 text-sm">
                        <ToggleRight size={18} />
                        نشط
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-red-400 text-sm">
                        <ToggleLeft size={18} />
                        غير نشط
                      </span>
                    )}
                  </button>
                </td>
                <td className="px-4 py-3">
                  <button onClick={() => openEdit(user)} className="p-1.5 hover:bg-blue-50 rounded-lg text-blue-600 transition-colors">
                    <Pencil size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={showForm} onClose={() => setShowForm(false)} title={editing ? 'تعديل مستخدم' : 'إضافة مستخدم'} size="md">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label="الاسم بالعربية *" value={form.nameAr} onChange={(e) => setForm({ ...form, nameAr: e.target.value })} />
            <Input label="الاسم بالإنجليزية" value={form.nameEn} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} />
          </div>
          {!editing && (
            <Input label="اسم المستخدم *" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} placeholder="لا يمكن تغييره لاحقاً" />
          )}
          <Input
            label={editing ? 'كلمة مرور جديدة (اتركه فارغاً لعدم التغيير)' : 'كلمة المرور *'}
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder="6 أحرف على الأقل"
          />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">الدور *</label>
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className="w-full px-4 py-2.5 rounded-lg border border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-orange-400"
            >
              {ROLES.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
          </div>
          <div className="flex gap-2 pt-2">
            <Button variant="secondary" className="flex-1" onClick={() => setShowForm(false)}>إلغاء</Button>
            <Button className="flex-1" loading={saving} onClick={handleSave}>
              {editing ? 'حفظ التعديلات' : 'إضافة المستخدم'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
