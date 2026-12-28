"use client";

import React, { createContext, useContext, useSyncExternalStore } from "react";

export interface CartCustomization {
  customName: string;
  quote: string;
  fontFamily: string;
  textColor: string;
  photoUrl: string | null;
  photoWidth: number;
  photoHeight: number;
  photoResolutionOk: boolean;
  photoZoom?: number;
  photoCrop?: "rounded" | "circle" | "square";
  giftWrap: boolean;
  greetingCardMessage: string;
  printReadySpec: string;
  printReadyExportUrl?: string | null;
}

export interface CartItem {
  id: string;
  productSlug: string;
  productName: string;
  printMethod: string;
  supplier?: string;
  sku: string;
  variantLabel: string;
  colorHex: string;
  unitPriceInr: number;
  quantity: number;
  customization: CartCustomization;
}

interface CartContextValue {
  items: CartItem[];
  totalCount: number;
  subtotalInr: number;
  giftWrapFeeInr: number;
  addItem: (item: Omit<CartItem, "id">) => void;
  updateQuantity: (id: string, quantity: number) => void;
  removeItem: (id: string) => void;
  clearCart: () => void;
}

const STORAGE_KEY = "giftcraft_cart_v1";
export const GIFT_WRAP_PRICE_INR = 79;

const EMPTY_CART: CartItem[] = [];
const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedItems: CartItem[] = EMPTY_CART;

function readStorageSnapshot(): CartItem[] {
  if (typeof window === "undefined") return EMPTY_CART;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedItems;
    cachedRaw = raw;
    if (!raw) {
      cachedItems = EMPTY_CART;
      return cachedItems;
    }
    const parsed = JSON.parse(raw) as CartItem[];
    cachedItems = Array.isArray(parsed) ? parsed : EMPTY_CART;
    return cachedItems;
  } catch {
    return EMPTY_CART;
  }
}

function writeStorage(nextItems: CartItem[]) {
  if (typeof window === "undefined") return;
  try {
    const raw = JSON.stringify(nextItems);
    cachedRaw = raw;
    cachedItems = nextItems;
    window.localStorage.setItem(STORAGE_KEY, raw);
    listeners.forEach((listener) => listener());
  } catch {
    // ignore storage quota errors
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const items = useSyncExternalStore(subscribe, readStorageSnapshot, () => EMPTY_CART);

  const addItem = (newItem: Omit<CartItem, "id">) => {
    const id = `${newItem.sku}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    writeStorage([...items, { ...newItem, id }]);
  };

  const updateQuantity = (id: string, quantity: number) => {
    const clamped = Math.max(1, Math.min(500, Math.floor(quantity)));
    writeStorage(items.map((item) => (item.id === id ? { ...item, quantity: clamped } : item)));
  };

  const removeItem = (id: string) => {
    writeStorage(items.filter((item) => item.id !== id));
  };

  const clearCart = () => {
    writeStorage(EMPTY_CART);
  };

  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotalInr = items.reduce((sum, item) => sum + item.unitPriceInr * item.quantity, 0);
  const giftWrapFeeInr = items.reduce(
    (sum, item) => sum + (item.customization.giftWrap ? GIFT_WRAP_PRICE_INR * item.quantity : 0),
    0
  );

  return (
    <CartContext.Provider
      value={{
        items,
        totalCount,
        subtotalInr,
        giftWrapFeeInr,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within CartProvider");
  }
  return ctx;
}
