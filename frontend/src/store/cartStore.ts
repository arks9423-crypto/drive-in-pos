import { create } from 'zustand';
import { CartItem, Product, SelectedExtra } from '@/types';

interface CartState {
  items: CartItem[];
  addItem: (product: Product, qty: number, extras: SelectedExtra[], notes: string) => void;
  removeItem: (productId: number) => void;
  updateQty: (productId: number, qty: number) => void;
  clearCart: () => void;
  totalAmount: () => number;
  totalItems: () => number;
}

export const useCartStore = create<CartState>((set, get) => ({
  items: [],

  addItem: (product, qty, extras, notes) => {
    set((state) => {
      const existing = state.items.find((i) => i.product.id === product.id);
      if (existing) {
        return {
          items: state.items.map((i) =>
            i.product.id === product.id
              ? { ...i, quantity: i.quantity + qty, selectedExtras: extras, notes }
              : i,
          ),
        };
      }
      return {
        items: [...state.items, { product, quantity: qty, selectedExtras: extras, notes }],
      };
    });
  },

  removeItem: (productId) => {
    set((state) => ({ items: state.items.filter((i) => i.product.id !== productId) }));
  },

  updateQty: (productId, qty) => {
    if (qty <= 0) {
      get().removeItem(productId);
      return;
    }
    set((state) => ({
      items: state.items.map((i) => (i.product.id === productId ? { ...i, quantity: qty } : i)),
    }));
  },

  clearCart: () => set({ items: [] }),

  totalAmount: () => {
    return get().items.reduce((sum, item) => {
      const extrasPrice = item.selectedExtras.reduce((s, e) => s + Number(e.extraPrice), 0);
      return sum + (Number(item.product.price) + extrasPrice) * item.quantity;
    }, 0);
  },

  totalItems: () => get().items.reduce((sum, item) => sum + item.quantity, 0),
}));
