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
import { useRouter } from "next/navigation";
import { bagLines, resizeLine } from "./bag-lines";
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
  ready: boolean;
  openBag: () => void;
  addItems: (items: CartItem[]) => string | null;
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

function getServerSnapshot() {
  return null;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const stored = useSyncExternalStore(subscribeToCart, readStoredCart, getServerSnapshot);
  const ready = stored !== null;
  const items = stored ?? EMPTY_CART;
  const router = useRouter();
  const openBag = useCallback(() => router.push("/carrito"), [router]);

  const addItems = useCallback(
    (items: CartItem[]) => {
      const next = [...readStoredCart()];
      for (const incoming of items) {
        const index = next.findIndex((item) => item.variantId === incoming.variantId);
        const quantity = (next[index]?.quantity ?? 0) + incoming.quantity;
        if (!Number.isSafeInteger(incoming.quantity) || incoming.quantity <= 0 || quantity > incoming.maxStock) {
          return "La cantidad solicitada supera las unidades disponibles.";
        }
        const item = { ...incoming, quantity };
        if (index === -1) next.push(item);
        else next[index] = item;
      }

      if (!writeStoredCart(next)) {
        return "No se pudo guardar tu bolsa en este navegador.";
      }
      openBag();
      return null;
    },
    [openBag]
  );

  const clearBag = useCallback(() => {
    writeStoredCart(EMPTY_CART);
  }, []);

  const totalItems = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const value = useMemo<CartContextValue>(
    () => ({ items, ready, totalItems, openBag, addItems, clearBag }),
    [items, ready, totalItems, openBag, addItems, clearBag]
  );

  return <CartContext value={value}>{children}</CartContext>;
}

export function useCart(): CartContextValue | null {
  return useContext(CartContext);
}

function reviewKey(items: CartItem[], attempt: number) {
  return JSON.stringify([attempt, items.map((item) => item.variantId)]);
}

// Limitar la verificación al tiempo que la clienta está en la página del carrito.
export function useCartReview() {
  const cart = useCart();
  const items = cart?.items ?? EMPTY_CART;
  const ready = cart?.ready ?? false;
  const [verification, setVerification] = useState<{
    key: string;
    pools?: CartItem[][];
    status: "failed" | "updated" | "verified";
  } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const retryCheck = useCallback(() => setAttempt((n) => n + 1), []);
  const key = reviewKey(items, attempt);
  const availability = verification?.key === key ? verification.status : "checking";

  const pools = verification?.key === key ? verification.pools : undefined;
  const lines = useMemo(() => bagLines(items, pools), [items, pools]);

  useEffect(() => {
    if (!ready) return;
    const snapshot = readStoredCart();
    if (!snapshot.length) return;
    const controller = new AbortController();
    const { signal } = controller;
    checkCart(snapshot, signal).then(({ checked, pools }) => {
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
      setVerification({ key, pools, status: changed ? "updated" : "verified" });
    }).catch(() => {
      if (!signal.aborted) setVerification({ key, status: "failed" });
    });
    return () => controller.abort();
  }, [ready, key]);

  const updateQuantity = useCallback((variantId: string, quantity: number) => {
    const current = readStoredCart();
    const line = bagLines(current, pools).find((row) => row.variantId === variantId);
    if (!line || current !== items) return;
    const next = resizeLine(current, line, quantity);
    if (!writeStoredCart(next)) return;
    // Al variar la cantidad solo se usan lotes ya verificados. Mantener la fila
    // y el foco mientras se vuelve a consultar un cambio de referencias.
    if (pools && verification) {
      setVerification({ ...verification, key: reviewKey(next, attempt) });
    }
  }, [attempt, items, pools, verification]);

  const subtotalCents = useMemo(
    () => items.reduce((sum, item) => sum + item.priceCents * item.quantity, 0),
    [items]
  );

  return { ready, lines, totalItems: cart?.totalItems ?? 0, subtotalCents, availability, retryCheck, updateQuantity };
}
