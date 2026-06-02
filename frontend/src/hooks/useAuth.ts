'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { ROLE_HOME } from '@/types';
import { getSocket, resetSocket } from '@/lib/socket';

export function useLogin() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { setAuth } = useAuthStore();
  const router = useRouter();

  const login = async (username: string, password: string) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/auth/login', { username, password });
      const { accessToken, user } = res.data;
      // Store token in cookie for middleware
      document.cookie = `pos_token=${accessToken}; path=/; max-age=${24 * 3600}`;
      setAuth(user, accessToken);
      // Use full page redirect to ensure cookie is set before middleware checks
      window.location.href = ROLE_HOME[user.role as keyof typeof ROLE_HOME] || '/login';
    } catch (err: any) {
      setError(err.response?.data?.message || 'فشل تسجيل الدخول');
    } finally {
      setLoading(false);
    }
  };

  return { login, loading, error };
}

export function useLogout() {
  const { logout } = useAuthStore();
  const router = useRouter();

  return () => {
    document.cookie = 'pos_token=; path=/; max-age=0';
    resetSocket();
    logout();
    router.push('/login');
  };
}
