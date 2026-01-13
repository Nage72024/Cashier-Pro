import { create } from 'zustand';

export type CartLine = {
  lineId: string;
  productId: string;
  variantId?: string | null;
  name: string;
  price: number;
  quantity: number;
  discount?: number;
  note?: string;
  modifiers?: Array<{
    id: string;
    name: string;
    additionalPrice: number;
  }>;
};

interface CartStore {
  items: CartLine[];
  generalDiscount: number; // خصم عام على الفاتورة
  addItem: (item: Omit<CartLine, 'lineId'>) => void;
  updateQuantity: (lineId: string, quantity: number) => void;
  updateItemDiscount: (lineId: string, discount: number) => void;
  updateItemNote: (lineId: string, note: string) => void;
  removeItem: (lineId: string) => void;
  setGeneralDiscount: (discount: number) => void;
  clearCart: () => void;
  loadCart: (items: Omit<CartLine, 'lineId'>[], generalDiscount?: number) => void;
  getSubtotal: () => number; // الإجمالي قبل الخصومات
  getTotal: () => number; // الإجمالي بعد الخصومات
  getTotalDiscount: () => number; // إجمالي الخصومات
}

export const useCartStore = create<CartStore>((set, get) => ({
  items: [],
  generalDiscount: 0,
  addItem: (item) => {
    const lineId = `${item.productId}-${item.variantId || 'default'}-${Date.now()}`;
    set((state) => {
      const existingItem = state.items.find(
        (i) => i.productId === item.productId && i.variantId === item.variantId,
      );
      if (existingItem) {
        return {
          items: state.items.map((i) =>
            i.lineId === existingItem.lineId
              ? { ...i, quantity: i.quantity + item.quantity }
              : i,
          ),
        };
      }
      return { items: [...state.items, { ...item, lineId }] };
    });
  },
  updateQuantity: (lineId, quantity) => {
    set((state) => ({
      items: state.items.map((item) =>
        item.lineId === lineId ? { ...item, quantity: Math.max(1, quantity) } : item,
      ),
    }));
  },
  updateItemDiscount: (lineId, discount) => {
    set((state) => ({
      items: state.items.map((item) =>
        item.lineId === lineId ? { ...item, discount: Math.max(0, discount) } : item,
      ),
    }));
  },
  updateItemNote: (lineId, note) => {
    set((state) => ({
      items: state.items.map((item) =>
        item.lineId === lineId ? { ...item, note } : item,
      ),
    }));
  },
  removeItem: (lineId) => {
    set((state) => ({
      items: state.items.filter((item) => item.lineId !== lineId),
    }));
  },
  setGeneralDiscount: (discount) => {
    set({ generalDiscount: Math.max(0, discount) });
  },
  clearCart: () => {
    set({ items: [], generalDiscount: 0 });
  },
  loadCart: (items, generalDiscount = 0) => {
    const cartItems: CartLine[] = items.map((item, index) => ({
      ...item,
      lineId: `${item.productId}-${item.variantId || 'default'}-${Date.now()}-${index}`,
    }));
    set({ items: cartItems, generalDiscount });
  },
  getSubtotal: () => {
    return get().items.reduce((sum, item) => {
      const itemTotal = item.price * item.quantity;
      const itemDiscount = item.discount ?? 0;
      return sum + itemTotal - itemDiscount;
    }, 0);
  },
  getTotalDiscount: () => {
    const itemsDiscount = get().items.reduce((sum, item) => sum + (item.discount ?? 0), 0);
    const generalDiscount = get().generalDiscount;
    return itemsDiscount + generalDiscount;
  },
  getTotal: () => {
    const subtotal = get().getSubtotal();
    const generalDiscount = get().generalDiscount;
    return Math.max(0, subtotal - generalDiscount);
  },
}));

