"use client";

import { useState } from "react";
import { Minus, Plus, ShoppingBag } from "lucide-react";
import { useCart, type CartItem } from "@/features/cart/cart-context";
import type { PublicProduct } from "@/features/catalog/queries";
import { selectedVariant } from "@/features/catalog/variant-groups";
import { formatPen, productHref } from "@/features/catalog/utils";
import { cn } from "@/lib/utils";

export function useProductChoice(product: PublicProduct, selectedId: string | null) {
  const cart = useCart();
  const [error, setError] = useState<string | null>(null);
  const variant = selectedVariant(product, selectedId);
  const stock = variant?.stock_quantity ?? 0;
  const lots = variant?.lots ?? (variant ? [{ ...variant, slug: product.slug }] : []);
  const available = lots.map((lot) => {
    const quantity = cart?.items.find((item) => item.variantId === lot.id)?.quantity ?? 0;
    return { lot, units: Math.max(0, lot.stock_quantity - quantity) };
  });
  const remaining = available.reduce((total, { units }) => total + units, 0);
  const price = variant?.price_cents ?? product.base_price_cents;
  const previous = variant?.reference === undefined ? product.compare_at_price_cents : variant.reference;
  const original = previous && previous > price ? previous : null;
  const image = (variant && product.variantImages?.[variant.id]) || product.imageUrl;
  const href = productHref(product.slug, variant?.id);
  const label = product.optionName || (product.store === "store" ? "Opción" : "Tono");
  const hasOptions = product.variants.length > 1 || (variant && !/^(estándar|default title)$/i.test(variant.name));
  const buttonText = !stock ? "Agotado" : !remaining ? "Máximo en bolsa" : "Agregar a la bolsa";

  function add(quantity: number) {
    if (!cart || !variant || !remaining) return false;
    const lines: CartItem[] = [];
    let pending = quantity;
    for (const { lot, units } of available) {
      const take = Math.min(pending, units);
      if (take <= 0) continue;
      lines.push({
        productId: lot.product_id,
        productSlug: lot.slug,
        productName: product.name,
        variantId: lot.id,
        variantName: variant.name,
        shadeHex: variant.shade_hex,
        priceCents: price,
        imageUrl: image,
        quantity: take,
        maxStock: lot.stock_quantity,
      });
      pending -= take;
    }
    if (pending || !lines.length) return false;
    const message = cart.addItems(lines);
    setError(message);
    return !message;
  }

  return {
    product, variant, stock, remaining, price, original, image, href, label, hasOptions,
    buttonText, canAdd: Boolean(cart && remaining), error, setError, add,
  };
}

type Choice = ReturnType<typeof useProductChoice>;

export function Price({ choice, compact = false }: { choice: Choice; compact?: boolean }) {
  return (
    <p className={cn("flex flex-wrap items-baseline gap-x-2 font-semibold text-wine", compact ? "text-sm sm:text-base" : "text-xl sm:text-2xl")}>
      <span>{formatPen(choice.price)}</span>
      {choice.original ? <s className={cn("font-normal text-ink-muted", compact ? "text-xs" : "text-base")}>{formatPen(choice.original)}</s> : null}
    </p>
  );
}

export function VariantOptions({ choice, onChange }: { choice: Choice; onChange: (id: string) => void }) {
  const { product, variant, label, hasOptions, stock } = choice;
  const sizes = [...new Set(product.variants.flatMap((v) => v.size ? [v.size] : []))];
  const options = product.variants.filter((v) => !variant?.size || v.size === variant.size);

  function selectSize(size: string) {
    const candidates = product.variants.filter((v) => v.size === size);
    const match = candidates.find((v) => v.tone === variant?.tone)
      ?? candidates.find((v) => v.stock_quantity > 0) ?? candidates[0];
    if (match) {
      choice.setError(null);
      onChange(match.id);
    }
  }
  return (
    <>
      {sizes.length > 0 && (
        <fieldset className="mt-5">
          <legend className="text-sm font-medium">Tamaño</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {sizes.map((size) => (
              <button key={size} type="button" aria-pressed={size === variant?.size} onClick={() => selectSize(size)}
                className="min-h-10 cursor-pointer rounded-full border border-black/40 px-4 text-sm aria-pressed:border-[#121212] aria-pressed:bg-[#121212] aria-pressed:text-white">
                {size}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      {hasOptions || (!variant && product.variants.length > 0) ? (
        <fieldset className="mt-5">
          <legend className="text-sm font-medium text-ink">{label}</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {options.map((option) => (
              <button
                type="button"
                key={option.id}
                aria-pressed={option.id === variant?.id}
                onClick={() => { choice.setError(null); onChange(option.id); }}
                className={cn(
                  "inline-flex min-h-10 max-w-full cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-left text-sm transition-colors hover:border-black",
                  option.id === variant?.id ? "border-[#121212] bg-[#121212] text-white" : "border-black/40 text-ink",
                  !option.stock_quantity && "line-through opacity-60"
                )}
              >
                {option.shade_hex ? <span className="size-4 shrink-0 rounded-full border border-black/10" style={{ backgroundColor: option.shade_hex }} /> : null}
                {option.tone ?? option.name}
                {!option.stock_quantity && <span className="sr-only">Agotado</span>}
              </button>
            ))}
          </div>
        </fieldset>
      ) : null}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-sm text-ink-muted" role="status">
        <span className="inline-flex items-center gap-2">
          <span className={cn("size-2 rounded-full", stock ? "bg-emerald-700" : "bg-destructive")} />
          {!variant && product.variants.length
            ? "La opción seleccionada ya no está disponible."
            : !stock ? "Agotado" : product.snapshot || stock > 5
              ? "Disponible" : stock === 1 ? "Última unidad" : `Solo quedan ${stock} unidades`}
        </span>
        {variant?.sku && <span className="break-all text-xs">SKU {variant.sku}</span>}
      </div>
    </>
  );
}

export function PurchaseControls({ choice, onAdded }: { choice: Choice; onAdded?: () => void }) {
  const [requested, setRequested] = useState(1);
  const quantity = Math.min(requested, Math.max(1, choice.remaining));

  return (
    <div className="mt-5">
      <div className="flex flex-wrap gap-3">
        <div className="flex h-12 items-center rounded-md border border-input">
          <button type="button" aria-label="Disminuir cantidad" className="grid h-full w-10 cursor-pointer place-items-center disabled:opacity-30" disabled={quantity <= 1} onClick={() => setRequested(quantity - 1)}>
            <Minus className="size-4" />
          </button>
          <output className="min-w-6 text-center text-sm font-medium">{quantity}</output>
          <button type="button" aria-label="Aumentar cantidad" className="grid h-full w-10 cursor-pointer place-items-center disabled:opacity-30" disabled={quantity >= choice.remaining} onClick={() => setRequested(quantity + 1)}>
            <Plus className="size-4" />
          </button>
        </div>
        <button
          type="button"
          disabled={!choice.canAdd}
          className="flex min-h-12 min-w-40 flex-1 cursor-pointer items-center justify-center gap-2 rounded-md bg-wine px-3 text-sm font-semibold text-white transition-colors hover:bg-wine-hover disabled:cursor-not-allowed disabled:opacity-55"
          onClick={() => {
            if (choice.add(quantity)) {
              setRequested(1);
              onAdded?.();
            }
          }}
        >
          <ShoppingBag className="size-4" />
          {choice.buttonText}
        </button>
      </div>
      {choice.error ? <p className="mt-2 text-sm text-destructive" role="alert">{choice.error}</p> : null}
    </div>
  );
}
