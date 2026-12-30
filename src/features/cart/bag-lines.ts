import type { CartItem } from "./cart-context";

export type BagLine = CartItem & { lots: CartItem[] };

// Las referencias adicionales se verifican al abrir la bolsa. Solo se guardan
// en el carrito las que se usen, siempre con su propio ID y stock.
export function bagLines(items: CartItem[], pools: CartItem[][] = []): BagLine[] {
  const lines: BagLine[] = [];
  const seen = new Set<string>();
  for (const item of items) {
    if (seen.has(item.variantId)) continue;
    const pool = pools.find((group) => group.some((lot) => lot.variantId === item.variantId));
    const lots = pool?.map((lot) => items.find((row) => row.variantId === lot.variantId) ?? lot);
    if (!lots || lots.some((lot) =>
      lot.quantity > lot.maxStock || lot.priceCents !== item.priceCents ||
      lot.variantName !== item.variantName || lot.productName !== item.productName
    )) {
      lines.push({ ...item, lots: [item] });
      continue;
    }
    for (const lot of lots) seen.add(lot.variantId);
    lines.push({
      ...item, lots,
      quantity: lots.reduce((n, lot) => n + lot.quantity, 0),
      maxStock: lots.reduce((n, lot) => n + lot.maxStock, 0),
    });
  }
  return lines;
}

export function resizeLine(items: CartItem[], line: BagLine, quantity: number) {
  if (!Number.isSafeInteger(quantity) || quantity < 0 || quantity > Math.max(line.quantity, line.maxStock)) return items;
  const ids = new Set(line.lots.map((lot) => lot.variantId));
  const index = items.findIndex((item) => ids.has(item.variantId));
  if (index < 0) return items;
  const next = items.filter((item) => !ids.has(item.variantId));
  let pending = quantity;
  const allocated: CartItem[] = [];
  for (const lot of line.lots) {
    // Permite reducir de uno en uno incluso si cayó el stock de una referencia.
    const take = Math.min(pending, Math.max(lot.maxStock, lot.quantity));
    if (take > 0) allocated.push({ ...lot, quantity: take });
    pending -= take;
  }
  if (pending) return items;
  next.splice(index, 0, ...allocated);
  return next;
}
