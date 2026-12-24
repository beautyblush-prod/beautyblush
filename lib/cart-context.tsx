'use client';

import { createContext, ReactNode, useContext, useEffect, useReducer, useState } from 'react';

export interface CartItem {
  product_id: string;
  variant_id: string | null;
  name: string;
  slug: string;
  image_url: string | null;
  variant_name: string | null;
  unit_price: number; // final price after discount
  original_price: number;
  discount_percent: number;
  quantity: number;
}

type CartAction =
  | { type: 'HYDRATE'; payload: CartItem[] }
  | { type: 'ADD_ITEM'; payload: CartItem }
  | { type: 'REMOVE_ITEM'; payload: { product_id: string; variant_id: string | null } }
  | { type: 'UPDATE_QTY'; payload: { product_id: string; variant_id: string | null; quantity: number } }
  | { type: 'CLEAR_CART' };

interface CartContextValue {
  items: CartItem[];
  itemCount: number;
  hydrated: boolean;
  totalAmount: number;
  addItem: (item: CartItem) => void;
  removeItem: (product_id: string, variant_id: string | null) => void;
  updateQty: (product_id: string, variant_id: string | null, quantity: number) => void;
  clearCart: () => void;
}

const STORAGE_KEY = 'beauty_blush_cart';

const same = (a: { product_id: string; variant_id: string | null }, b: { product_id: string; variant_id: string | null }) =>
  a.product_id === b.product_id && a.variant_id === b.variant_id;

function reducer(items: CartItem[], action: CartAction): CartItem[] {
  switch (action.type) {
    case 'HYDRATE':
      return action.payload;
    case 'ADD_ITEM':
      if (items.some(i => same(i, action.payload))) {
        return items.map(i => (same(i, action.payload) ? { ...i, quantity: i.quantity + action.payload.quantity } : i));
      }
      return [...items, action.payload];
    case 'REMOVE_ITEM':
      return items.filter(i => !same(i, action.payload));
    case 'UPDATE_QTY':
      if (action.payload.quantity <= 0) return items.filter(i => !same(i, action.payload));
      return items.map(i => (same(i, action.payload) ? { ...i, quantity: action.payload.quantity } : i));
    case 'CLEAR_CART':
      return [];
    default:
      return items;
  }
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, dispatch] = useReducer(reducer, []);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) dispatch({ type: 'HYDRATE', payload: JSON.parse(stored) });
    } catch {
      // ignore bad data
    }
    setHydrated(true);
  }, []);

  // Only save after loading, otherwise the empty cart overwrites the saved one
  useEffect(() => {
    if (hydrated) localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, hydrated]);

  const value: CartContextValue = {
    items,
    itemCount: items.reduce((sum, i) => sum + i.quantity, 0),
    hydrated,
    totalAmount: items.reduce((sum, i) => sum + i.unit_price * i.quantity, 0),
    addItem: item => dispatch({ type: 'ADD_ITEM', payload: item }),
    removeItem: (product_id, variant_id) => dispatch({ type: 'REMOVE_ITEM', payload: { product_id, variant_id } }),
    updateQty: (product_id, variant_id, quantity) =>
      dispatch({ type: 'UPDATE_QTY', payload: { product_id, variant_id, quantity } }),
    clearCart: () => dispatch({ type: 'CLEAR_CART' }),
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>');
  return ctx;
}
