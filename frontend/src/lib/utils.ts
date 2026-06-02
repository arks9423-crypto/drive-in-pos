import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPrice(amount: number): string {
  return `${Number(amount).toFixed(3)} ر.ع`;
}

export function formatTime(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleTimeString('ar-OM', { hour: '2-digit', minute: '2-digit' });
}

export function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('ar-OM', { year: 'numeric', month: 'long', day: 'numeric' });
}

export function minutesAgo(dateStr: string): number {
  return Math.floor((Date.now() - new Date(dateStr).getTime()) / 60000);
}

export function getStatusColor(status: string): string {
  switch (status) {
    case 'new': return 'bg-red-500 text-white';
    case 'preparing': return 'bg-yellow-400 text-black';
    case 'ready': return 'bg-green-500 text-white';
    case 'paid': return 'bg-blue-500 text-white';
    case 'delivered': return 'bg-gray-500 text-white';
    case 'cancelled': return 'bg-gray-300 text-gray-700';
    case 'pending': return 'bg-orange-400 text-white';
    default: return 'bg-gray-200 text-gray-700';
  }
}
