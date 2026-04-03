'use client';

import { createContext, useCallback, useContext, useSyncExternalStore, useMemo } from 'react';

interface CartItem {
  sku: string;
  quantity: number;
}

interface CartContextType {
  items: CartItem[];
  totalItems: number;
  addItem: (sku: string) => void;
  removeItem: (sku: string) => void;
  clearCart: () => void;
  isInCart: (sku: string) => boolean;
}

const CartContext = createContext<CartContextType>({
  items: [],
  totalItems: 0,
  addItem: () => {},
  removeItem: () => {},
  clearCart: () => {},
  isInCart: () => false,
});

export function useCart() {
  return useContext(CartContext);
}

const STORAGE_KEY = 'cart';
const EMPTY_CART: CartItem[] = [];
let cartListeners: Array<() => void> = [];
let cachedCart: CartItem[] = EMPTY_CART;
let cachedCartRaw: string | null = null;

function emitCartChange() {
  for (const l of cartListeners) l();
}

function subscribeCart(listener: () => void) {
  cartListeners = [...cartListeners, listener];
  return () => { cartListeners = cartListeners.filter((l) => l !== listener); };
}

function getCartSnapshot(): CartItem[] {
  if (typeof window === 'undefined') return EMPTY_CART;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === cachedCartRaw) return cachedCart;
    cachedCartRaw = stored;
    cachedCart = stored ? JSON.parse(stored) : EMPTY_CART;
    return cachedCart;
  } catch { return EMPTY_CART; }
}

function getCartServerSnapshot(): CartItem[] {
  return EMPTY_CART;
}

function setCartStorage(items: CartItem[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  emitCartChange();
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const items = useSyncExternalStore(subscribeCart, getCartSnapshot, getCartServerSnapshot);

  const addItem = useCallback((sku: string) => {
    const current = getCartSnapshot();
    if (current.some((i) => i.sku === sku)) return;
    setCartStorage([...current, { sku, quantity: 1 }]);
  }, []);

  const removeItem = useCallback((sku: string) => {
    setCartStorage(getCartSnapshot().filter((i) => i.sku !== sku));
  }, []);

  const clearCart = useCallback(() => setCartStorage([]), []);

  const isInCart = useCallback((sku: string) => items.some((i) => i.sku === sku), [items]);

  const value = useMemo(() => ({
    items,
    totalItems: items.length,
    addItem,
    removeItem,
    clearCart,
    isInCart,
  }), [items, addItem, removeItem, clearCart, isInCart]);

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
}
