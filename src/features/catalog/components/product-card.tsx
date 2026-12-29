"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Eye, ShoppingBag, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/features/cart/cart-context";
import type { PublicProduct } from "@/features/catalog/queries";
import { cn } from "@/lib/utils";

interface ProductCardProps {
  product: PublicProduct;
}

function formatPen(cents: number): string {
  return new Intl.NumberFormat("es-PE", {
    style: "currency",
    currency: "PEN",
  }).format(cents / 100);
}

export function ProductCard({ product }: ProductCardProps) {
  const cart = useCart();
  const variants = product.variants;
  const firstAvailable =
    variants.find((v) => v.stock_quantity > 0) ?? variants[0] ?? null;

  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    firstAvailable?.id ?? null
  );
  const [quickViewOpen, setQuickViewOpen] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  const activeVariant =
    variants.find((v) => v.id === selectedVariantId) ?? firstAvailable;

  const displayPriceCents =
    activeVariant?.price_cents ?? product.base_price_cents;
  const totalStock = variants.reduce((sum, v) => sum + v.stock_quantity, 0);
  const activeStock = activeVariant?.stock_quantity ?? 0;
  const isOutOfStock = totalStock <= 0;

  const handleAddToBag = () => {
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
      1
    );
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1400);
  };

  return (
    <>
      <article className="group flex flex-col bg-white">
        {/* Contenedor visual cuadrado estilo Sephora */}
        <div className="relative aspect-[4/5] w-full overflow-hidden bg-nude">
          <Link
            href={`/producto/${product.slug}`}
            className="block size-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Image
              src={product.imageUrl}
              alt={product.name}
              fill
              sizes="(max-width: 639px) 50vw, (max-width: 1023px) 33vw, 25vw"
              className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
            />
          </Link>

          {/* Badges superiores */}
          <div className="pointer-events-none absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
            {product.is_featured ? (
              <span className="bg-white/92 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-wine backdrop-blur-xs">
                Destacado
              </span>
            ) : null}
            {isOutOfStock ? (
              <span className="bg-ink/85 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-white">
                Agotado
              </span>
            ) : null}
          </div>

          {/* Botón flotante Vista rápida estilo Sephora */}
          <div className="absolute inset-x-2.5 bottom-2.5 flex items-center gap-1.5 opacity-100 transition-opacity duration-200 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
            <button
              type="button"
              onClick={() => setQuickViewOpen(true)}
              className="flex h-9 flex-1 items-center justify-center gap-1.5 bg-white/95 px-2.5 text-[11px] font-medium uppercase tracking-[0.1em] text-wine shadow-xs backdrop-blur-xs transition-colors hover:bg-wine hover:text-white cursor-pointer"
            >
              <Eye className="size-3.5" strokeWidth={1.7} />
              <span>Vista rápida</span>
            </button>
          </div>
        </div>

        {/* Info del producto */}
        <div className="mt-3 flex flex-1 flex-col">
          {product.category ? (
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-rose">
              {product.category.name}
            </p>
          ) : null}

          <Link
            href={`/producto/${product.slug}`}
            className="mt-1 line-clamp-2 text-sm font-medium leading-snug text-ink transition-colors hover:text-wine sm:text-[0.95rem]"
          >
            {product.name}
          </Link>

          {product.short_description ? (
            <p className="mt-1 line-clamp-1 text-xs text-ink-muted">
              {product.short_description}
            </p>
          ) : null}

          {/* Swatches de tonos interactivos */}
          {variants.length > 0 ? (
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              {variants.slice(0, 6).map((variant) => {
                const isSelected = activeVariant?.id === variant.id;
                const soldOut = variant.stock_quantity <= 0;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={() => setSelectedVariantId(variant.id)}
                    title={`${variant.name}${soldOut ? " (Agotado)" : ""}`}
                    aria-label={`Seleccionar tono ${variant.name}`}
                    aria-pressed={isSelected}
                    className={cn(
                      "relative size-5 rounded-full border transition-transform cursor-pointer",
                      isSelected
                        ? "scale-110 border-wine ring-2 ring-wine/30 ring-offset-1"
                        : "border-border hover:scale-105",
                      soldOut && "opacity-45"
                    )}
                    style={{
                      backgroundColor: variant.shade_hex ?? "#e8d5d3",
                    }}
                  />
                );
              })}
              {variants.length > 6 ? (
                <span className="text-[11px] text-ink-muted">
                  +{variants.length - 6}
                </span>
              ) : null}
            </div>
          ) : null}

          {activeVariant ? (
            <p className="mt-1.5 text-[11px] text-ink-muted">
              Tono: <span className="text-ink">{activeVariant.name}</span>
            </p>
          ) : null}

          <div className="mt-auto pt-2.5 flex items-center justify-between gap-2">
            <div className="flex items-baseline gap-2">
              <span className="text-sm font-semibold text-wine sm:text-base">
                {formatPen(displayPriceCents)}
              </span>
              {product.compare_at_price_cents &&
              product.compare_at_price_cents > displayPriceCents ? (
                <span className="text-xs text-ink-muted line-through">
                  {formatPen(product.compare_at_price_cents)}
                </span>
              ) : null}
            </div>

            {cart && activeVariant ? (
              <button
                type="button"
                disabled={activeStock <= 0}
                onClick={handleAddToBag}
                aria-label={`Agregar ${product.name} a la bolsa`}
                className="inline-flex h-8 items-center gap-1 rounded-md border border-wine/30 bg-blush px-2.5 text-xs font-medium text-wine transition-colors hover:bg-wine hover:text-white disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
              >
                <ShoppingBag className="size-3.5" strokeWidth={1.7} />
                <span>{justAdded ? "¡Listo!" : "Agregar"}</span>
              </button>
            ) : null}
          </div>
        </div>
      </article>

      {/* Modal Vista Rápida estilo Sephora */}
      {quickViewOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Vista rápida de ${product.name}`}
        >
          <button
            type="button"
            aria-label="Cerrar vista rápida"
            onClick={() => setQuickViewOpen(false)}
            className="fixed inset-0 bg-[#2b151b]/45 backdrop-blur-[2px] animate-overlay-in cursor-pointer"
          />

          <div className="relative z-10 grid w-full max-w-3xl grid-cols-1 overflow-hidden rounded-lg border border-border bg-white shadow-xl md:grid-cols-2 animate-slide-down-soft">
            <button
              type="button"
              onClick={() => setQuickViewOpen(false)}
              aria-label="Cerrar"
              className="absolute right-3 top-3 z-20 inline-flex size-9 items-center justify-center rounded-full bg-white/90 text-ink transition-colors hover:bg-blush hover:text-wine cursor-pointer"
            >
              <X className="size-5" strokeWidth={1.6} />
            </button>

            <div className="relative aspect-square w-full bg-nude">
              <Image
                src={product.imageUrl}
                alt={product.name}
                fill
                sizes="(max-width: 767px) 100vw, 380px"
                className="object-cover"
              />
            </div>

            <div className="flex flex-col justify-between p-6 sm:p-7">
              <div>
                {product.category ? (
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-rose">
                    {product.category.name}
                  </p>
                ) : null}

                <h2 className="mt-1.5 font-serif text-2xl font-medium text-wine">
                  {product.name}
                </h2>

                <div className="mt-2 flex items-baseline gap-2.5">
                  <span className="text-lg font-semibold text-ink">
                    {formatPen(displayPriceCents)}
                  </span>
                  {product.compare_at_price_cents &&
                  product.compare_at_price_cents > displayPriceCents ? (
                    <span className="text-sm text-ink-muted line-through">
                      {formatPen(product.compare_at_price_cents)}
                    </span>
                  ) : null}
                </div>

                {product.short_description ? (
                  <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                    {product.short_description}
                  </p>
                ) : null}

                {variants.length > 0 ? (
                  <div className="mt-5">
                    <p className="text-xs font-medium text-ink">
                      Tono seleccionado:{" "}
                      <span className="text-wine">
                        {activeVariant?.name ?? "Estándar"}
                      </span>
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {variants.map((variant) => {
                        const isSelected = activeVariant?.id === variant.id;
                        const soldOut = variant.stock_quantity <= 0;
                        return (
                          <button
                            key={variant.id}
                            type="button"
                            onClick={() => setSelectedVariantId(variant.id)}
                            title={variant.name}
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors cursor-pointer",
                              isSelected
                                ? "border-wine bg-blush font-medium text-wine"
                                : "border-border bg-white text-ink hover:border-wine/50",
                              soldOut && "opacity-50"
                            )}
                          >
                            {variant.shade_hex ? (
                              <span
                                className="inline-block size-3 rounded-full border border-border/80"
                                style={{ backgroundColor: variant.shade_hex }}
                              />
                            ) : null}
                            <span>{variant.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : null}

                <p className="mt-4 text-xs text-ink-muted">
                  {activeStock > 5
                    ? `Disponible (${activeStock} unidades)`
                    : activeStock > 0
                      ? `¡Últimas ${activeStock} unidades!`
                      : "Agotado temporalmente"}
                </p>
              </div>

              <div className="mt-6 space-y-2.5 border-t border-border/70 pt-5">
                <Button
                  type="button"
                  size="lg"
                  disabled={!cart || !activeVariant || activeStock <= 0}
                  onClick={() => {
                    handleAddToBag();
                    setQuickViewOpen(false);
                  }}
                  className="h-11 w-full bg-wine text-xs font-medium uppercase tracking-[0.12em] hover:bg-wine-hover"
                >
                  <ShoppingBag className="size-4" />
                  {activeStock > 0 ? "Agregar a la bolsa" : "Agotado"}
                </Button>

                <Link
                  href={`/producto/${product.slug}`}
                  onClick={() => setQuickViewOpen(false)}
                  className="flex h-10 w-full items-center justify-center rounded-lg border border-border text-xs font-medium uppercase tracking-[0.1em] text-ink transition-colors hover:bg-nude"
                >
                  Ver ficha completa
                </Link>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
