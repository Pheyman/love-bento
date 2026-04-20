import { create } from 'zustand';
import { CartItem, MenuItem } from '@/types';

export interface CartStore {
  items: CartItem[];
  addItem: (menuItem: MenuItem) => void;
  removeItem: (menuItemId: string) => void;
  deleteItem: (menuItemId: string) => void;
  clearCart: () => void;
  getTotalPrice: () => number;
  getTotalCount: () => number;
}

export const useCartStore = create<CartStore>((set, get) => ({
  items: [],

  addItem: (menuItem: MenuItem) => {
    set((state) => {
      const existing = state.items.find(
        (item) => item.menuItem.id === menuItem.id
      );
      if (existing) {
        return {
          items: state.items.map((item) =>
            item.menuItem.id === menuItem.id
              ? { ...item, quantity: item.quantity + 1 }
              : item
          ),
        };
      }
      return { items: [...state.items, { menuItem, quantity: 1 }] };
    });
  },

  removeItem: (menuItemId: string) => {
    set((state) => {
      const existing = state.items.find(
        (item) => item.menuItem.id === menuItemId
      );
      if (!existing) return state;
      if (existing.quantity <= 1) {
        return {
          items: state.items.filter(
            (item) => item.menuItem.id !== menuItemId
          ),
        };
      }
      return {
        items: state.items.map((item) =>
          item.menuItem.id === menuItemId
            ? { ...item, quantity: item.quantity - 1 }
            : item
        ),
      };
    });
  },

  deleteItem: (menuItemId: string) => {
    set((state) => ({
      items: state.items.filter((item) => item.menuItem.id !== menuItemId),
    }));
  },

  clearCart: () => set({ items: [] }),

  getTotalPrice: () => {
    return get().items.reduce(
      (sum, item) => sum + item.menuItem.price * item.quantity,
      0
    );
  },

  getTotalCount: () => {
    return get().items.length;
  },
}));
