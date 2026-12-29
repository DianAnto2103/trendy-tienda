"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, Minus, Plus, ShieldCheck, ShoppingBag, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/features/cart/cart-context";
import type { PublicProduct } from "@/features/catalog/queries";
import { cn } from "@/lib/utils";

interface ProductDetailViewProps {
  product: PublicProduct;
}

function formatPen(cents: number): string {
  return new Intl.NumberFormat("es-PE", {
    style: "currency",
    currency: "PEN",
  }).format(cents / 100);
}

export function ProductDetailView({ product }: ProductDetailViewProps) {
  const cart = useCart();
  const variants = product.variants;
  const firstAvailable =
    variants.find((v) => v.stock_quantity > 0) ?? variants[0] ?? null;

  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    firstAvailable?.id ?? null
  );
  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);

  const activeVariant =
    variants.find((v) => v.id === selectedVariantId) ?? firstAvailable;

  const displayPriceCents =
    activeVariant?.price_cents ?? product.base_price_cents;
  const activeStock = activeVariant?.stock_quantity ?? 0;

  const handleSelectVariant = (variantId: string) => {
    setSelectedVariantId(variantId);
    setQuantity(1);
  };

  const handleAdd = () => {
    if (!cart || !activeVariant || activeStock <= 0) return;
    cart.addItem(
      {
        productId: product.id,
        productSlug: product.slug,
        productName: product.name,
        variantId: activeVariant.id,
        variantName: activeVariant.name,
        shadeHex: activeVariant.shade_hex,
        priceCents: displayPriceCents,
        imageUrl: product.imageUrl,
        maxStock: activeStock,
      },
      quantity
    );
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1800);
  };

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6 sm:py-12 lg:px-10">
      {/* Breadcrumb */}
      <nav
        aria-label="Ruta de navegación"
        className="mb-6 flex flex-wrap items-center gap-2 text-xs text-ink-muted"
      >
        <Link href="/maquillaje" className="hover:text-wine">
          Inicio
        </Link>
        <span>/</span>
        <Link href="/catalogo" className="hover:text-wine">
          Catálogo
        </Link>
        {product.category ? (
          <>
            <span>/</span>
            <Link
              href={`/catalogo?categoria=${product.category.slug}`}
              className="hover:text-wine"
            >
              {product.category.name}
            </Link>
          </>
        ) : null}
        <span>/</span>
        <span className="font-medium text-ink">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
        {/* Columna izquierda: Galería principal */}
        <div className="lg:col-span-6">
          <div className="relative aspect-square w-full overflow-hidden bg-nude">
            <Image
              src={product.imageUrl}
              alt={product.name}
              fill
              priority
              sizes="(max-width: 1023px) 100vw, 50vw"
              className="object-cover"
            />
            {product.is_featured ? (
              <span className="absolute left-4 top-4 bg-white/92 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-wine">
                Selección Trendy
              </span>
            ) : null}
          </div>
        </div>

        {/* Columna derecha: Selector de tonos, precio y compra */}
        <div className="flex flex-col lg:col-span-6">
          {product.category ? (
            <Link
              href={`/catalogo?categoria=${product.category.slug}`}
              className="text-xs font-semibold uppercase tracking-[0.18em] text-rose hover:underline"
            >
              {product.category.name}
            </Link>
          ) : null}

          <h1 className="mt-2 font-serif text-3xl font-medium leading-tight text-wine sm:text-4xl">
            {product.name}
          </h1>

          {product.short_description ? (
            <p className="mt-3 text-base leading-relaxed text-ink-muted">
              {product.short_description}
            </p>
          ) : null}

          <div className="mt-5 flex items-baseline gap-3 border-b border-border pb-5">
            <span className="font-serif text-3xl font-medium text-ink">
              {formatPen(displayPriceCents)}
            </span>
            {product.compare_at_price_cents &&
            product.compare_at_price_cents > displayPriceCents ? (
              <span className="text-base text-ink-muted line-through">
                {formatPen(product.compare_at_price_cents)}
              </span>
            ) : null}
          </div>

          {/* Selector de tonos / variantes estilo Sephora */}
          {variants.length > 0 ? (
            <div className="mt-6">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-ink">
                  Tono / presentación:{" "}
                  <strong className="text-wine">
                    {activeVariant?.name ?? "Estándar"}
                  </strong>
                </span>
                {activeVariant?.sku ? (
                  <span className="text-xs text-ink-muted">
                    SKU: {activeVariant.sku}
                  </span>
                ) : null}
              </div>

              <div className="mt-3 flex flex-wrap gap-2.5">
                {variants.map((variant) => {
                  const isSelected = activeVariant?.id === variant.id;
                  const soldOut = variant.stock_quantity <= 0;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => handleSelectVariant(variant.id)}
                      aria-pressed={isSelected}
                      className={cn(
                        "inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium transition-all cursor-pointer",
                        isSelected
                          ? "border-wine bg-blush text-wine ring-2 ring-wine/20"
                          : "border-border bg-white text-ink hover:border-wine/50",
                        soldOut && "opacity-50"
                      )}
                    >
                      {variant.shade_hex ? (
                        <span
                          className="inline-block size-4 rounded-full border border-border"
                          style={{ backgroundColor: variant.shade_hex }}
                        />
                      ) : null}
                      <span>{variant.name}</span>
                      {soldOut ? (
                        <span className="text-[10px] text-ink-muted">
                          (Agotado)
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* Disponibilidad */}
          <div className="mt-5">
            {activeStock > 5 ? (
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-wine">
                <Check className="size-4" />
                En stock ({activeStock} unidades disponibles)
              </p>
            ) : activeStock > 0 ? (
              <p className="text-xs font-medium text-rose">
                ¡Pocas unidades! Solo quedan {activeStock} en este tono.
              </p>
            ) : (
              <p className="text-xs font-medium text-destructive">
                Tono agotado temporalmente.
              </p>
            )}
          </div>

          {/* Cantidad + Botón agregar a la bolsa */}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="inline-flex h-12 items-center justify-between rounded-md border border-border bg-white px-2 sm:w-36">
              <button
                type="button"
                aria-label="Disminuir cantidad"
                disabled={quantity <= 1 || activeStock <= 0}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="inline-flex size-8 items-center justify-center rounded text-ink transition-colors hover:bg-blush disabled:opacity-40 cursor-pointer"
              >
                <Minus className="size-4" />
              </button>
              <span className="text-sm font-semibold text-ink">{quantity}</span>
              <button
                type="button"
                aria-label="Aumentar cantidad"
                disabled={quantity >= activeStock || activeStock <= 0}
                onClick={() =>
                  setQuantity((q) => Math.min(activeStock, q + 1))
                }
                className="inline-flex size-8 items-center justify-center rounded text-ink transition-colors hover:bg-blush disabled:opacity-40 cursor-pointer"
              >
                <Plus className="size-4" />
              </button>
            </div>

            <Button
              type="button"
              size="lg"
              disabled={!cart || !activeVariant || activeStock <= 0}
              onClick={handleAdd}
              className="h-12 flex-1 bg-wine text-xs font-medium uppercase tracking-[0.14em] text-primary-foreground hover:bg-wine-hover"
            >
              <ShoppingBag className="size-4" />
              {addedFeedback
                ? "¡Agregado a tu bolsa!"
                : activeStock > 0
                  ? "Agregar a la bolsa"
                  : "Agotado"}
            </Button>
          </div>

          {/* Beneficios rápidos */}
          <div className="mt-7 grid grid-cols-1 gap-3 rounded-lg border border-border bg-nude/40 p-4 sm:grid-cols-2">
            <div className="flex items-start gap-2.5">
              <Truck className="mt-0.5 size-4 shrink-0 text-wine" />
              <div>
                <p className="text-xs font-semibold text-ink">
                  Envíos a todo el país
                </p>
                <p className="text-[11px] text-ink-muted">
                  Despacho rápido a Lima y provincias.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-wine" />
              <div>
                <p className="text-xs font-semibold text-ink">
                  Compra segura Trendy
                </p>
                <p className="text-[11px] text-ink-muted">
                  Productos originales y selección curada.
                </p>
              </div>
            </div>
          </div>

          {product.description ? (
            <div className="mt-8 border-t border-border pt-6">
              <h2 className="font-serif text-lg font-medium text-wine">
                Detalles del producto
              </h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-muted">
                {product.description}
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
