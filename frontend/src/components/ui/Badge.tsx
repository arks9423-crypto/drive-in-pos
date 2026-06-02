import { cn } from '@/lib/utils';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'new' | 'preparing' | 'ready' | 'paid' | 'delivered' | 'cancelled' | 'pending';
  className?: string;
}

const variantClasses: Record<string, string> = {
  new: 'bg-red-100 text-red-700 border-red-200',
  preparing: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  ready: 'bg-green-100 text-green-700 border-green-200',
  paid: 'bg-blue-100 text-blue-700 border-blue-200',
  delivered: 'bg-gray-100 text-gray-600 border-gray-200',
  cancelled: 'bg-gray-100 text-gray-500 border-gray-200',
  pending: 'bg-orange-100 text-orange-700 border-orange-200',
};

export default function Badge({ children, variant = 'pending', className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border',
        variantClasses[variant] || variantClasses.pending,
        className,
      )}
    >
      {children}
    </span>
  );
}
