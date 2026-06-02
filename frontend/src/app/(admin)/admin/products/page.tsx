'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Product, Department } from '@/types';
import { formatPrice } from '@/lib/utils';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import Input from '@/components/ui/Input';
import { Plus, Pencil, Trash2, ToggleLeft, ToggleRight, Image } from 'lucide-react';

export default function ProductsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [filterDept, setFilterDept] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    nameAr: '', nameEn: '', descriptionAr: '', price: '', departmentId: '',
    imageUrl: '', isAvailable: true, sortOrder: '0',
  });

  const { data: products = [] } = useQuery<Product[]>({
    queryKey: ['products-admin', filterDept],
    queryFn: () =>
      api.get('/products', { params: filterDept ? { departmentId: filterDept } : {} })
        .then((r) => r.data),
  });

  const { data: departments = [] } = useQuery<Department[]>({
    queryKey: ['departments'],
    queryFn: () => api.get('/departments').then((r) => r.data),
  });

  const openEdit = (product: Product) => {
    setEditing(product);
    setForm({
      nameAr: product.nameAr,
      nameEn: product.nameEn,
      descriptionAr: product.descriptionAr || '',
      price: String(product.price),
      departmentId: String(product.departmentId),
      imageUrl: product.imageUrl || '',
      isAvailable: product.isAvailable,
      sortOrder: String(product.sortOrder),
    });
    setShowForm(true);
  };

  const openCreate = () => {
    setEditing(null);
    setForm({ nameAr: '', nameEn: '', descriptionAr: '', price: '', departmentId: String(departments[0]?.id || ''), imageUrl: '', isAvailable: true, sortOrder: '0' });
    setShowForm(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        ...form,
        price: Number(form.price),
        departmentId: Number(form.departmentId),
        sortOrder: Number(form.sortOrder),
      };
      if (editing) {
        await api.patch(`/products/${editing.id}`, payload);
      } else {
        await api.post('/products', payload);
      }
      queryClient.invalidateQueries({ queryKey: ['products-admin'] });
      setShowForm(false);
    } catch (err: any) {
      alert(err.response?.data?.message || 'حدث خطأ');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('هل أنت متأكد من حذف هذا المنتج؟')) return;
    await api.delete(`/products/${id}`);
    queryClient.invalidateQueries({ queryKey: ['products-admin'] });
  };

  const handleToggle = async (id: number) => {
    await api.patch(`/products/${id}/toggle-available`);
    queryClient.invalidateQueries({ queryKey: ['products-admin'] });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res = await api.post('/uploads/image', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setForm((f) => ({ ...f, imageUrl: res.data.url }));
    } catch {
      alert('فشل رفع الصورة');
    }
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">إدارة المنتجات</h1>
        <Button onClick={openCreate} className="flex items-center gap-2">
          <Plus size={18} />
          منتج جديد
        </Button>
      </div>

      {/* Department Filter */}
      <div className="flex gap-2 mb-5 flex-wrap">
        <button
          onClick={() => setFilterDept(null)}
          className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${!filterDept ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
        >
          الكل ({products.length})
        </button>
        {departments.map((dept) => (
          <button
            key={dept.id}
            onClick={() => setFilterDept(dept.id)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${filterDept === dept.id ? 'text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
            style={filterDept === dept.id ? { backgroundColor: dept.color } : {}}
          >
            {dept.nameAr}
          </button>
        ))}
      </div>

      {/* Products Table */}
      <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="px-4 py-3 text-right text-sm font-semibold text-gray-600">المنتج</th>
              <th className="px-4 py-3 text-right text-sm font-semibold text-gray-600">القسم</th>
              <th className="px-4 py-3 text-right text-sm font-semibold text-gray-600">السعر</th>
              <th className="px-4 py-3 text-right text-sm font-semibold text-gray-600">الحالة</th>
              <th className="px-4 py-3 text-right text-sm font-semibold text-gray-600">الإجراءات</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr key={product.id} className="border-b hover:bg-gray-50 transition-colors">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    {product.imageUrl ? (
                      <img src={product.imageUrl} alt={product.nameAr} className="w-10 h-10 rounded-lg object-cover" />
                    ) : (
                      <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center text-lg">
                        {product.department?.key === 'sandwiches' ? '🥪' :
                         product.department?.key === 'pizza' ? '🍕' : '🍖'}
                      </div>
                    )}
                    <div>
                      <p className="font-semibold text-sm">{product.nameAr}</p>
                      {product.descriptionAr && (
                        <p className="text-xs text-gray-500 line-clamp-1">{product.descriptionAr}</p>
                      )}
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span
                    className="px-2 py-1 rounded-full text-xs font-semibold text-white"
                    style={{ backgroundColor: product.department?.color || '#888' }}
                  >
                    {product.department?.nameAr}
                  </span>
                </td>
                <td className="px-4 py-3 font-bold text-orange-600">
                  {formatPrice(product.price)}
                </td>
                <td className="px-4 py-3">
                  <button onClick={() => handleToggle(product.id)}>
                    {product.isAvailable ? (
                      <span className="flex items-center gap-1 text-green-600 text-sm">
                        <ToggleRight size={20} />
                        متاح
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-red-400 text-sm">
                        <ToggleLeft size={20} />
                        غير متاح
                      </span>
                    )}
                  </button>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <button onClick={() => openEdit(product)} className="p-1.5 hover:bg-blue-50 rounded-lg text-blue-600 transition-colors">
                      <Pencil size={16} />
                    </button>
                    <button onClick={() => handleDelete(product.id)} className="p-1.5 hover:bg-red-50 rounded-lg text-red-500 transition-colors">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Form Modal */}
      <Modal
        open={showForm}
        onClose={() => setShowForm(false)}
        title={editing ? 'تعديل المنتج' : 'إضافة منتج جديد'}
        size="lg"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label="الاسم بالعربية *" value={form.nameAr} onChange={(e) => setForm({ ...form, nameAr: e.target.value })} placeholder="شاورما دجاج" />
            <Input label="الاسم بالإنجليزية" value={form.nameEn} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} placeholder="Chicken Shawarma" />
          </div>
          <Input label="الوصف بالعربية" value={form.descriptionAr} onChange={(e) => setForm({ ...form, descriptionAr: e.target.value })} placeholder="وصف المنتج..." />
          <div className="grid grid-cols-2 gap-4">
            <Input label="السعر (ر.ع) *" type="number" step="0.001" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="0.000" />
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">القسم *</label>
              <select
                value={form.departmentId}
                onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
                className="w-full px-4 py-2.5 rounded-lg border border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-orange-400"
              >
                {departments.map((dept) => (
                  <option key={dept.id} value={dept.id}>{dept.nameAr}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">صورة المنتج</label>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg cursor-pointer text-sm font-medium transition-colors">
                <Image size={16} />
                اختر صورة
                <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} />
              </label>
              {form.imageUrl && (
                <img src={form.imageUrl} className="w-12 h-12 rounded-lg object-cover border" alt="" />
              )}
            </div>
          </div>
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={form.isAvailable}
              onChange={(e) => setForm({ ...form, isAvailable: e.target.checked })}
              className="w-4 h-4 accent-orange-500"
            />
            <span className="text-sm font-medium">متاح للطلب</span>
          </label>
          <div className="flex gap-2 pt-2">
            <Button variant="secondary" className="flex-1" onClick={() => setShowForm(false)}>إلغاء</Button>
            <Button className="flex-1" loading={saving} onClick={handleSave}>
              {editing ? 'حفظ التعديلات' : 'إضافة المنتج'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
