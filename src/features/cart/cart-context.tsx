"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { checkCart } from "./check-cart";
import { isSupabaseConfigured } from "@/lib/supabase/config";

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
  availability: "checking" | "failed" | "updated" | "verified";
  retryCheck: () => void;
  openBag: () => void;
  closeBag: () => void;
  addItem: (item: Omit<CartItem, "quantity">, quantity?: number) => string | null;
  updateQuantity: (variantId: string, quantity: number) => void;
  removeItem: (variantId: string) => void;
  clearBag: () => void;
}

const STORAGE_KEY = isSupabaseConfigured() ? "trendy_bag_v1" : "trendy_preview_v1";
const CART_EVENT = "trendy-cart-change";
const EMPTY_CART: CartItem[] = [];

let cachedRaw: string | null = null;
let cachedParsed: CartItem[] = EMPTY_CART;

// La vista previa y Supabase usan identificadores distintos. La existencia y
// pertenencia de cada variante se comprueban en checkCart contra su catálogo.
function isStoredItem(item: unknown): item is CartItem {
  if (!item || typeof item !== "object") return false;
  const value = item as Partial<CartItem>;
  return typeof value.productId === "string" && value.productId.length > 0
    && typeof value.variantId === "string" && value.variantId.length > 0
    && typeof value.productSlug === "string" && typeof value.productName === "string"
    && typeof value.variantName === "string" && typeof value.imageUrl === "string"
    && (value.shadeHex === null || typeof value.shadeHex === "string")
    && typeof value.quantity === "number" && Number.isSafeInteger(value.quantity) && value.quantity > 0
    && typeof value.priceCents === "number" && Number.isSafeInteger(value.priceCents) && value.priceCents >= 0
    && typeof value.maxStock === "number" && Number.isSafeInteger(value.maxStock) && value.maxStock >= 0;
}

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
    const parsed: unknown = JSON.parse(raw);
    const byVariant = new Map<string, CartItem>();
    if (Array.isArray(parsed)) {
      for (const item of parsed) {
        if (isStoredItem(item)) byVariant.set(item.variantId, item);
      }
    }
    cachedParsed = Array.from(byVariant.values());
    return cachedParsed;
  } catch {
    cachedRaw = null;
    cachedParsed = EMPTY_CART;
    return EMPTY_CART;
  }
}

function writeStoredCart(items: CartItem[]): boolean {
  try {
    const raw = JSON.stringify(items);
    window.localStorage.setItem(STORAGE_KEY, raw);
    cachedRaw = raw;
    cachedParsed = items;
    window.dispatchEvent(new Event(CART_EVENT));
    return true;
  } catch {
    return false;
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
  const [verification, setVerification] = useState<{
    key: string;
    status: CartContextValue["availability"];
  } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const retryCheck = useCallback(() => setAttempt((n) => n + 1), []);
  const key = JSON.stringify([attempt, items.map((item) => item.variantId)]);
  const availability = verification?.key === key ? verification.status : "checking";

  useEffect(() => {
    if (!isBagOpen) return;
    const snapshot = readStoredCart();
    if (!snapshot.length) return;
    const controller = new AbortController();
    const { signal } = controller;
    checkCart(snapshot, signal).then((checked) => {
      if (signal.aborted) return;
      // No sobrescribir cambios de cantidad ni volver a insertar productos eliminados.
      const current = readStoredCart();
      if (current.some((item, i) => item.variantId !== checked[i]?.variantId)
          || current.length !== checked.length) return;
      const next = current.map((item, i) => ({ ...checked[i], quantity: item.quantity }));
      const changed = JSON.stringify(current) !== JSON.stringify(next);
      if (changed && !writeStoredCart(next)) {
        setVerification({ key, status: "failed" });
        return;
      }
      setVerification({ key, status: changed ? "updated" : "verified" });
    }).catch(() => {
      if (!signal.aborted) setVerification({ key, status: "failed" });
    });
    return () => controller.abort();
  }, [isBagOpen, key]);

  const openBag = useCallback(() => setIsBagOpen(true), []);
  const closeBag = useCallback(() => {
    setIsBagOpen(false);
    setVerification(null);
  }, []);

  const addItem = useCallback(
    (incoming: Omit<CartItem, "quantity">, quantity = 1) => {
      const prev = readStoredCart();
      const index = prev.findIndex((item) => item.variantId === incoming.variantId);
      const total = (prev[index]?.quantity ?? 0) + quantity;
      if (!Number.isSafeInteger(quantity) || quantity <= 0 || total > incoming.maxStock) {
        return "La cantidad solicitada supera las unidades disponibles.";
      }

      const next = [...prev];
      const item = { ...incoming, quantity: total };
      if (index === -1) next.push(item);
      else next[index] = item;

      if (!writeStoredCart(next)) {
        return "No se pudo guardar tu bolsa en este navegador.";
      }
      setIsBagOpen(true);
      return null;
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
              ? { ...item, quantity: Math.min(quantity, Math.max(item.quantity, item.maxStock)) }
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
      availability,
      retryCheck,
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
      availability,
      retryCheck,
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
