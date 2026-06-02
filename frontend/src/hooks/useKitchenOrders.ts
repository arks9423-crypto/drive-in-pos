'use client';

import { useEffect, useState, useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { OrderItem } from '@/types';
import { useSoundNotification } from './useSoundNotification';

export function useKitchenOrders(departmentId: number) {
  const queryClient = useQueryClient();
  const { playNewOrder } = useSoundNotification();

  const { data: items = [], isLoading } = useQuery<OrderItem[]>({
    queryKey: ['kitchen-orders', departmentId],
    queryFn: () => api.get(`/orders/kitchen/${departmentId}`).then((r) => r.data),
    refetchInterval: 30_000,
  });

  useEffect(() => {
    const socket = getSocket();

    const handleNewOrder = (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['kitchen-orders', departmentId] });
      playNewOrder();
    };

    const handleItemUpdate = (data: any) => {
      if (data.departmentId === departmentId) {
        queryClient.invalidateQueries({ queryKey: ['kitchen-orders', departmentId] });
      }
    };

    socket.on('new_order', handleNewOrder);
    socket.on('item_status_updated', handleItemUpdate);
    socket.on('order_cancelled', () => {
      queryClient.invalidateQueries({ queryKey: ['kitchen-orders', departmentId] });
    });

    return () => {
      socket.off('new_order', handleNewOrder);
      socket.off('item_status_updated', handleItemUpdate);
    };
  }, [departmentId, queryClient, playNewOrder]);

  const updateItemStatus = async (itemId: number, status: string) => {
    await api.patch(`/orders/items/${itemId}/status`, { status });
    queryClient.invalidateQueries({ queryKey: ['kitchen-orders', departmentId] });
  };

  // Group items by order
  const orderGroups = items.reduce<Record<string, { orderId: number; orderNumber: number; carNumber: string; createdAt: string; items: OrderItem[] }>>(
    (acc, item) => {
      const key = String(item.orderId);
      if (!acc[key]) {
        acc[key] = {
          orderId: item.orderId,
          orderNumber: (item as any).order?.orderNumber || item.orderId,
          carNumber: (item as any).order?.carNumber || '',
          createdAt: item.createdAt,
          items: [],
        };
      }
      acc[key].items.push(item);
      return acc;
    },
    {},
  );

  return { orderGroups: Object.values(orderGroups), isLoading, updateItemStatus };
}
