"use client";

import { useState } from "react";
import Image from "next/image";
import { missingPhoto } from "../product-media";
import { Minus, Plus } from "lucide-react";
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
  const buttonText = !stock ? "Agotado" : !remaining ? "Máximo en el carrito" : "Agregar al carrito";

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
    <p className={cn("flex flex-wrap items-baseline gap-x-[14px] text-ink", compact
      ? "text-base leading-[1.5] tracking-[1px]"
      : "text-base leading-[1.8] tracking-[1.3px] min-[750px]:text-lg")}>
      {choice.original && <s className={cn("text-ink-muted", compact ? "text-xs" : "text-sm")}>
        <span className="sr-only">Precio habitual </span>{formatPen(choice.original)}
      </s>}
      <span>{choice.original && <span className="sr-only">Precio de oferta </span>}{formatPen(choice.price)}</span>
      {choice.original && !compact && <span className="self-center rounded-full bg-ink px-[13px] py-[6px] text-xs leading-none tracking-[1px] text-white">Oferta</span>}
    </p>
  );
}

export function VariantOptions({ choice, onChange, thumbnails = false }: { choice: Choice; onChange: (id: string) => void; thumbnails?: boolean }) {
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
        <fieldset className="mt-[15px] min-w-0 text-[13px] leading-[1.5] tracking-[.4px] text-ink-muted">
          <legend>Tamaño</legend>
          <div className="mt-2 flex flex-wrap gap-[9px]">
            {sizes.map((size) => (
              <button key={size} type="button" aria-pressed={size === variant?.size} onClick={() => selectSize(size)}
                className="min-h-9 cursor-pointer rounded-full border border-black/50 px-5 text-sm leading-none tracking-[1px] text-ink aria-pressed:border-[#121212] aria-pressed:bg-[#121212] aria-pressed:text-white">
                {size}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      {hasOptions || (!variant && product.variants.length > 0) ? (
        <fieldset className="mt-[15px] min-w-0 text-[13px] leading-[1.5] tracking-[.4px] text-ink-muted">
          <legend>{label}<span className="sr-only"> {variant?.tone}</span></legend>
          <div className="mt-2 flex flex-wrap gap-[9px]">
            {options.map((option) => (
              <button
                type="button"
                key={option.id}
                aria-pressed={option.id === variant?.id}
                onClick={() => { choice.setError(null); onChange(option.id); }}
                className={cn(
                  "inline-flex min-h-9 max-w-full cursor-pointer items-center gap-2 rounded-full border px-5 py-[5px] text-left text-sm leading-none tracking-[1px] transition-colors hover:border-black",
                  option.id === variant?.id ? "border-[#121212] bg-[#121212] text-white" : "border-black/50 text-ink",
                  !option.stock_quantity && "line-through opacity-60"
                )}
              >
                {thumbnails && option.shade_hex ? <span className="size-4 shrink-0 rounded-full border border-black/10" style={{ backgroundColor: option.shade_hex }} /> : null}
                {thumbnails && !option.shade_hex && product.variantImages?.[option.id] && product.variantImages[option.id] !== missingPhoto && (
                  <Image src={product.variantImages[option.id]} unoptimized={product.variantImages[option.id].startsWith("http")} width={26} height={26} className="-ml-2 size-[26px] rounded-full bg-white object-cover" alt="" />
                )}
                {option.tone ?? option.name}
                {!option.stock_quantity && <span className="sr-only">Agotado</span>}
              </button>
            ))}
          </div>
        </fieldset>
      ) : null}
      <div className="mt-[15px] flex flex-wrap items-center justify-between gap-2 text-[15px] leading-[1.8] text-ink-muted min-[750px]:text-base" role="status">
        <span className="inline-flex items-center gap-2 pl-[3px]">
          <span className={cn("mr-1 size-2 rounded-full ring-[3px]", !stock ? "bg-neutral-500 ring-neutral-500/25" : stock <= 5 ? "bg-[#ee9441] ring-[#ee9441]/25" : "bg-emerald-600 ring-emerald-600/25")} />
          {!variant && product.variants.length
            ? "La opción seleccionada ya no está disponible."
            : !stock ? "Agotado" : product.snapshot || stock > 5
              ? "Disponible" : stock === 1 ? "Última unidad" : `¡Pocas unidades! Quedan ${stock}`}
        </span>
        {variant?.sku && <span className="sr-only">SKU {variant.sku}</span>}
      </div>
    </>
  );
}

export function PurchaseControls({ choice, onAdded }: { choice: Choice; onAdded?: () => void }) {
  const [requested, setRequested] = useState(1);
  const quantity = Math.min(requested, Math.max(1, choice.remaining));

  return (
    <div className="mt-[15px]">
      <div className="max-w-[440px]">
        <p className="mb-[5px] text-[13px] leading-[1.5] tracking-[.4px] text-ink-muted">Cantidad</p>
        <div className="flex h-[47px] w-[142px] items-center justify-between border border-ink/50 text-ink">
          <button type="button" aria-label="Disminuir cantidad" className="grid h-full w-11 cursor-pointer place-items-center disabled:opacity-30" disabled={quantity <= 1} onClick={() => setRequested(quantity - 1)}>
            <Minus className="size-[14px]" strokeWidth={1.4} />
          </button>
          <output className="min-w-6 text-center text-sm">{quantity}</output>
          <button type="button" aria-label="Aumentar cantidad" className="grid h-full w-11 cursor-pointer place-items-center disabled:opacity-30" disabled={quantity >= choice.remaining} onClick={() => setRequested(quantity + 1)}>
            <Plus className="size-[14px]" strokeWidth={1.4} />
          </button>
        </div>
        <button
          type="button"
          disabled={!choice.canAdd}
          className="mt-[25px] flex min-h-[47px] w-full cursor-pointer items-center justify-center bg-wine px-3 text-[15px] tracking-[1px] text-white transition-shadow hover:ring-1 hover:ring-wine disabled:cursor-not-allowed disabled:opacity-55"
          onClick={() => {
            if (choice.add(quantity)) {
              setRequested(1);
              onAdded?.();
            }
          }}
        >
          {choice.buttonText}
        </button>
      </div>
      {choice.error ? <p className="mt-2 text-sm text-destructive" role="alert">{choice.error}</p> : null}
    </div>
  );
}
