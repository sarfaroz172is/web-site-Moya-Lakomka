import { create } from "zustand";
import { Product } from "../types";

export interface CartItem {
  product: Product;
  quantity: number;
}

interface CartState {
  items: CartItem[];
  promoCode: string | null;
  discountPercentage: number;
  addItem: (product: Product, quantity?: number) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  applyPromo: (code: string) => boolean;
  totalItems: () => number;
  subtotal: () => number;
  totalWithDiscount: () => number;
}

export const useCartStore = create<CartState>((set, get) => {
  // Load initial cart from localStorage if available
  const getInitialItems = (): CartItem[] => {
    try {
      const saved = localStorage.getItem("lakomka_cart");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  };

  const saveCart = (items: CartItem[]) => {
    localStorage.setItem("lakomka_cart", JSON.stringify(items));
  };

  return {
    items: getInitialItems(),
    promoCode: null,
    discountPercentage: 0,

    addItem: (product, quantity = 1) => {
      set((state) => {
        const existingIndex = state.items.findIndex(
          (item) => item.product.id === product.id
        );
        let newItems;
        if (existingIndex > -1) {
          newItems = [...state.items];
          newItems[existingIndex].quantity += quantity;
        } else {
          newItems = [...state.items, { product, quantity }];
        }
        saveCart(newItems);
        return { items: newItems };
      });
    },

    removeItem: (productId) => {
      set((state) => {
        const newItems = state.items.filter((item) => item.product.id !== productId);
        saveCart(newItems);
        return { items: newItems };
      });
    },

    updateQuantity: (productId, quantity) => {
      set((state) => {
        if (quantity <= 0) {
          const newItems = state.items.filter((item) => item.product.id !== productId);
          saveCart(newItems);
          return { items: newItems };
        }
        const newItems = state.items.map((item) =>
          item.product.id === productId ? { ...item, quantity } : item
        );
        saveCart(newItems);
        return { items: newItems };
      });
    },

    clearCart: () => {
      localStorage.removeItem("lakomka_cart");
      set({ items: [], promoCode: null, discountPercentage: 0 });
    },

    applyPromo: (code) => {
      const formattedCode = code.toUpperCase().trim();
      if (formattedCode === "DETSTVO" || formattedCode === "ЛАКОМКА") {
        set({ promoCode: formattedCode, discountPercentage: 15 });
        return true;
      }
      if (formattedCode === "SWEET10") {
        set({ promoCode: formattedCode, discountPercentage: 10 });
        return true;
      }
      // Support for invite-a-friend referrals (e.g., LAKOMKA-DFE34A)
      if (formattedCode.startsWith("LAKOMKA-") && formattedCode.length >= 10) {
        set({ promoCode: formattedCode, discountPercentage: 10 });
        return true;
      }
      return false;
    },

    totalItems: () => {
      return get().items.reduce((sum, item) => sum + item.quantity, 0);
    },

    subtotal: () => {
      return get().items.reduce(
        (sum, item) => sum + item.product.price * item.quantity,
        0
      );
    },

    totalWithDiscount: () => {
      const sub = get().subtotal();
      return Math.round(sub * (1 - get().discountPercentage / 100));
    },
  };
});
