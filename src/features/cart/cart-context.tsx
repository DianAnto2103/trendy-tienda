"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

export interface CartItem {
  productId: string;
  productSlug: string;
  productName: string;
  variantId: string;
  variantName: string;
  shadeHex: string | null;
  priceCents: number;
  imageUrl: string;
  quantity: number;
  maxStock: number;
}

interface CartContextValue {
  items: CartItem[];
  totalItems: number;
  subtotalCents: number;
  isBagOpen: boolean;
  openBag: () => void;
  closeBag: () => void;
  addItem: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  updateQuantity: (variantId: string, quantity: number) => void;
  removeItem: (variantId: string) => void;
  clearBag: () => void;
}

const STORAGE_KEY = "trendy_bag_v1";
const CART_EVENT = "trendy-cart-change";
const EMPTY_CART: CartItem[] = [];

let cachedRaw: string | null = null;
let cachedParsed: CartItem[] = EMPTY_CART;

function readStoredCart(): CartItem[] {
  if (typeof window === "undefined") return EMPTY_CART;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = EMPTY_CART;
      return cachedParsed;
    }
    const parsed = JSON.parse(raw);
    cachedParsed = Array.isArray(parsed) ? parsed : EMPTY_CART;
    return cachedParsed;
  } catch {
    return EMPTY_CART;
  }
}

function writeStoredCart(items: CartItem[]) {
  try {
    const raw = JSON.stringify(items);
    cachedRaw = raw;
    cachedParsed = items;
    window.localStorage.setItem(STORAGE_KEY, raw);
    window.dispatchEvent(new Event(CART_EVENT));
  } catch {
    // Ignorar errores de almacenamiento
  }
}

function subscribeToCart(callback: () => void) {
  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === STORAGE_KEY) {
      callback();
    }
  };
  window.addEventListener(CART_EVENT, callback);
  window.addEventListener("storage", handleStorage);
  return () => {
    window.removeEventListener(CART_EVENT, callback);
    window.removeEventListener("storage", handleStorage);
  };
}

function getServerSnapshot(): CartItem[] {
  return EMPTY_CART;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const items = useSyncExternalStore(
    subscribeToCart,
    readStoredCart,
    getServerSnapshot
  );
  const [isBagOpen, setIsBagOpen] = useState(false);

  const openBag = useCallback(() => setIsBagOpen(true), []);
  const closeBag = useCallback(() => setIsBagOpen(false), []);

  const addItem = useCallback(
    (incoming: Omit<CartItem, "quantity">, quantity = 1) => {
      if (incoming.maxStock <= 0 || quantity <= 0) return;

      const prev = readStoredCart();
      const existingIndex = prev.findIndex(
        (item) => item.variantId === incoming.variantId
      );

      let next: CartItem[];
      if (existingIndex === -1) {
        next = [
          ...prev,
          {
            ...incoming,
            quantity: Math.min(quantity, incoming.maxStock),
          },
        ];
      } else {
        next = [...prev];
        const current = next[existingIndex];
        next[existingIndex] = {
          ...current,
          maxStock: incoming.maxStock,
          priceCents: incoming.priceCents,
          quantity: Math.min(current.quantity + quantity, incoming.maxStock),
        };
      }

      writeStoredCart(next);
      setIsBagOpen(true);
    },
    []
  );

  const updateQuantity = useCallback((variantId: string, quantity: number) => {
    const prev = readStoredCart();
    const next =
      quantity <= 0
        ? prev.filter((item) => item.variantId !== variantId)
        : prev.map((item) =>
            item.variantId === variantId
              ? { ...item, quantity: Math.min(quantity, item.maxStock) }
              : item
          );
    writeStoredCart(next);
  }, []);

  const removeItem = useCallback((variantId: string) => {
    const prev = readStoredCart();
    writeStoredCart(prev.filter((item) => item.variantId !== variantId));
  }, []);

  const clearBag = useCallback(() => {
    writeStoredCart(EMPTY_CART);
  }, []);

  const totalItems = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotalCents = useMemo(
    () => items.reduce((sum, item) => sum + item.priceCents * item.quantity, 0),
    [items]
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      totalItems,
      subtotalCents,
      isBagOpen,
      openBag,
      closeBag,
      addItem,
      updateQuantity,
      removeItem,
      clearBag,
    }),
    [
      items,
      totalItems,
      subtotalCents,
      isBagOpen,
      openBag,
      closeBag,
      addItem,
      updateQuantity,
      removeItem,
      clearBag,
    ]
  );

  return <CartContext value={value}>{children}</CartContext>;
}

export function useCart(): CartContextValue | null {
  return useContext(CartContext);
}
