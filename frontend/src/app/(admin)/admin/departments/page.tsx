'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Department } from '@/types';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import Input from '@/components/ui/Input';
import { Pencil, Building2 } from 'lucide-react';

export default function DepartmentsPage() {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<Department | null>(null);
  const [form, setForm] = useState({ nameAr: '', nameEn: '', color: '#6B7280' });
  const [saving, setSaving] = useState(false);

  const { data: departments = [] } = useQuery<Department[]>({
    queryKey: ['departments'],
    queryFn: () => api.get('/departments').then((r) => r.data),
  });

  const openEdit = (dept: Department) => {
    setEditing(dept);
    setForm({ nameAr: dept.nameAr, nameEn: dept.nameEn, color: dept.color });
  };

  const handleSave = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      await api.patch(`/departments/${editing.id}`, form);
      queryClient.invalidateQueries({ queryKey: ['departments'] });
      setEditing(null);
    } catch (err: any) {
      alert(err.response?.data?.message || 'حدث خطأ');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">إدارة الأقسام</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {departments.map((dept) => (
          <div
            key={dept.id}
            className="bg-white rounded-2xl border overflow-hidden shadow-sm"
          >
            <div className="h-3" style={{ backgroundColor: dept.color }} />
            <div className="p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: dept.color + '20' }}
                  >
                    <Building2 size={20} style={{ color: dept.color }} />
                  </div>
                  <div>
                    <h3 className="font-bold">{dept.nameAr}</h3>
                    <p className="text-xs text-gray-500">{dept.nameEn}</p>
                  </div>
                </div>
                <button
                  onClick={() => openEdit(dept)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-500"
                >
                  <Pencil size={16} />
                </button>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full border border-gray-200" style={{ backgroundColor: dept.color }} />
                <span className="text-xs text-gray-500 font-mono">{dept.color}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Modal open={!!editing} onClose={() => setEditing(null)} title="تعديل القسم" size="sm">
        <div className="space-y-4">
          <Input label="الاسم بالعربية" value={form.nameAr} onChange={(e) => setForm({ ...form, nameAr: e.target.value })} />
          <Input label="الاسم بالإنجليزية" value={form.nameEn} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">لون القسم</label>
            <div className="flex items-center gap-3">
              <input type="color" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} className="w-12 h-10 rounded cursor-pointer border border-gray-200" />
              <span className="text-sm font-mono text-gray-600">{form.color}</span>
            </div>
          </div>
          <div className="flex gap-2 pt-2">
            <Button variant="secondary" className="flex-1" onClick={() => setEditing(null)}>إلغاء</Button>
            <Button className="flex-1" loading={saving} onClick={handleSave}>حفظ</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
