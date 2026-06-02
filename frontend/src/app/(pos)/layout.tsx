'use client';

import { useEffect } from 'react';
import { useAuthStore } from '@/store/authStore';
import { getSocket } from '@/lib/socket';
import SocketProvider from '@/providers/SocketProvider';
import { useRouter } from 'next/navigation';
import { LogOut, Home } from 'lucide-react';
import { useLogout } from '@/hooks/useAuth';
import Link from 'next/link';

function NavBar() {
  const user = useAuthStore((s) => s.user);
  const logout = useLogout();

  const roleLabels: Record<string, string> = {
    admin: 'المدير',
    cashier: 'الكاشير',
    waiter: 'ويتر',
    sandwiches_staff: 'قسم الساندويشات',
    pizza_staff: 'قسم البيتزا',
    grills_staff: 'قسم المشويات',
  };

  return (
    <header className="bg-gray-900 text-white px-4 py-3 flex items-center justify-between shadow-lg no-print">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center">
          <span className="text-white font-bold text-sm">D</span>
        </div>
        <div>
          <span className="font-bold">درايف إن POS</span>
          <span className="text-gray-400 text-sm mr-2">| {roleLabels[user?.role || ''] || user?.role}</span>
        </div>
      </div>
      <div className="flex items-center gap-4">
        <span className="text-gray-300 text-sm hidden sm:block">{user?.nameAr}</span>
        <button
          onClick={logout}
          className="flex items-center gap-1.5 text-gray-400 hover:text-red-400 transition-colors text-sm"
        >
          <LogOut size={16} />
          <span className="hidden sm:block">خروج</span>
        </button>
      </div>
    </header>
  );
}

export default function PosLayout({ children }: { children: React.ReactNode }) {
  const token = useAuthStore((s) => s.token);
  const router = useRouter();

  useEffect(() => {
    if (!token) {
      router.push('/login');
      return;
    }
    const socket = getSocket();
    if (!socket.connected) socket.connect();
  }, [token, router]);

  return (
    <SocketProvider>
      <div className="min-h-screen flex flex-col bg-gray-50">
        <NavBar />
        <main className="flex-1 overflow-hidden">{children}</main>
      </div>
    </SocketProvider>
  );
}
