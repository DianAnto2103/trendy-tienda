"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, MapPin, Package, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart, type CartItem } from "@/features/cart/cart-context";
import { formatPen, productHref } from "@/features/catalog/utils";

const steps = ["Entrega", "Revisión", "Fin"];
const zones = [
  {
    label: "Lima",
    mode: "Motorizado",
    destinations: ["Miraflores", "San Borja", "San Isidro"],
    Icon: Truck,
  },
  {
    label: "Provincias",
    mode: "Agencia de transporte",
    destinations: ["Arequipa", "Cusco", "Trujillo"],
    Icon: Package,
  },
];

function BagSummary({ items, edit }: { items: CartItem[]; edit: () => void }) {
  const subtotal = items.reduce((sum, item) => sum + item.priceCents * item.quantity, 0);
  return (
    <aside aria-labelledby="summary-title" className="min-w-0 rounded-lg bg-blush p-5 sm:p-7">
      <div className="flex items-center justify-between gap-2">
        <h2 id="summary-title" className="font-serif text-2xl text-wine">Tu bolsa</h2>
        <button type="button" onClick={edit} className="py-2 text-sm font-medium text-wine underline underline-offset-4">
          Editar bolsa
        </button>
      </div>
      <ul className="divide-y divide-wine/10">
        {items.map((item) => (
          <li key={item.variantId} className="flex items-center gap-3 py-4">
            <div className="relative size-16 shrink-0 overflow-hidden rounded-md bg-white sm:size-20">
              <Image src={item.imageUrl} alt="" fill unoptimized={item.imageUrl.startsWith("http")} sizes="80px" className="object-contain" />
            </div>
            <div className="min-w-0 flex-1 text-sm">
              <Link href={productHref(item.productSlug, item.variantId)} className="font-medium wrap-anywhere hover:underline">
                {item.productName}
              </Link>
              <p className="mt-1 text-xs text-ink-muted wrap-anywhere">
                {item.variantName} · {item.quantity} × {formatPen(item.priceCents)}
              </p>
            </div>
            <span className="text-sm font-medium tabular-nums">{formatPen(item.priceCents * item.quantity)}</span>
          </li>
        ))}
      </ul>
      <dl className="border-t border-wine/15 pt-4">
        <div className="flex justify-between text-sm text-ink-muted">
          <dt>Envío</dt>
          <dd>Por calcular</dd>
        </div>
        <div className="mt-3 flex items-baseline justify-between gap-3 text-wine">
          <dt className="font-medium">Total de productos</dt>
          <dd className="whitespace-nowrap font-serif text-2xl">{formatPen(subtotal)}</dd>
        </div>
      </dl>
    </aside>
  );
}

function DeliveryPreview({ items, edit }: { items: CartItem[]; edit: () => void }) {
  const [step, setStep] = useState(0);
  const [zoneIndex, setZoneIndex] = useState(0);
  const [destination, setDestination] = useState("");
  const [showError, setShowError] = useState(false);
  const destinationSelect = useRef<HTMLSelectElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const zone = zones[zoneIndex];

  function goTo(next: number) {
    setStep(next);
    requestAnimationFrame(() => heading.current?.focus());
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-12">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-wine">
        Vista previa de compra
      </p>
      <h1 ref={heading} tabIndex={-1} className="mt-2 scroll-mt-28 font-serif text-3xl text-wine outline-none sm:text-4xl">
        {["Elige tu entrega", "Revisa tu selección", "Simulación finalizada"][step]}
      </h1>
      <ol aria-label="Pasos de compra" className="my-7 flex max-w-md gap-2 text-sm">
        {steps.map((label, index) => (
          <li
            key={label}
            aria-current={index === step ? "step" : undefined}
            className={`flex flex-1 items-center gap-1.5 border-t-2 pt-2 ${index <= step ? "border-wine font-semibold text-wine" : "border-border text-ink-muted"}`}
          >
            {index < step ? <Check aria-hidden className="size-4" /> : index + 1}
            {label}
          </li>
        ))}
      </ol>

      {step === 2 ? (
        <div className="max-w-xl rounded-lg bg-blush p-6 sm:p-9">
          <Check className="mb-3 size-8 text-wine" aria-hidden />
          <p>Tu bolsa sigue intacta. No se creó ningún pedido ni se realizó un cobro.</p>
          <Link href="/catalogo" className="mt-6 inline-flex items-center gap-2 font-medium text-wine underline underline-offset-4">
            Volver al catálogo <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      ) : (
        <div className="grid items-start gap-7 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
          <div>
            <p className="mb-6 text-sm leading-relaxed text-ink-muted">
              Prueba el recorrido con un destino de ejemplo. No se enviarán datos ni se realizará ningún cobro.
            </p>
            {step === 0 ? (
              <fieldset>
                <legend className="font-medium">Zona de entrega</legend>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {zones.map(({ label, mode, Icon }, index) => (
                    <label key={label} className="flex cursor-pointer items-start gap-3 rounded-md border p-4 has-checked:border-wine has-checked:bg-blush has-focus-visible:ring-2 has-focus-visible:ring-wine">
                      <Icon aria-hidden className="size-5 text-wine" />
                      <span className="flex-1 text-sm font-medium">
                        {label}
                        <span className="mt-1 block text-xs font-normal text-ink-muted">{mode}</span>
                      </span>
                      <input
                        type="radio"
                        name="preview-zone"
                        checked={zoneIndex === index}
                        className="mt-0.5 size-4 accent-wine"
                        onChange={() => {
                          setZoneIndex(index);
                          setDestination("");
                          setShowError(false);
                        }}
                      />
                    </label>
                  ))}
                </div>
                <label htmlFor="preview-destination" className="mt-6 block font-medium">
                  {zoneIndex === 0 ? "Distrito" : "Ciudad"} de ejemplo
                </label>
                <select
                  id="preview-destination"
                  ref={destinationSelect}
                  value={destination}
                  required
                  aria-invalid={showError}
                  aria-describedby={showError ? "destination-error" : undefined}
                  onChange={(event) => {
                    setDestination(event.target.value);
                    setShowError(false);
                  }}
                  className="mt-2 h-12 w-full rounded-md border bg-white px-3 focus-visible:ring-2 focus-visible:ring-wine"
                >
                  <option value="">Elige un destino</option>
                  {zone.destinations.map((place) => <option key={place}>{place}</option>)}
                </select>
                {showError && (
                  <p id="destination-error" role="alert" className="mt-2 text-sm text-destructive">
                    Selecciona un destino de ejemplo para continuar.
                  </p>
                )}
              </fieldset>
            ) : (
              <section className="border-y py-5">
                <h2 className="flex items-center gap-2 font-medium">
                  <MapPin aria-hidden className="size-5 text-wine" /> Entrega de ejemplo
                </h2>
                <p className="mt-3">{destination} · {zone.label}</p>
                <p className="mt-1 text-sm text-ink-muted">{zone.mode}</p>
                <button type="button" onClick={() => goTo(0)} className="mt-4 flex items-center gap-2 text-sm font-medium text-wine underline underline-offset-4">
                  <ArrowLeft aria-hidden className="size-4" /> Cambiar destino
                </button>
              </section>
            )}
          </div>
          <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <BagSummary items={items} edit={edit} />
          </div>
          <Button
            className="h-12 w-full rounded-md bg-wine px-4 font-medium text-primary-foreground hover:bg-wine-hover"
            type="button"
            onClick={() => {
              if (!zone.destinations.includes(destination)) {
                setShowError(true);
                destinationSelect.current?.focus();
                return;
              }
              goTo(step + 1);
            }}
          >
            {step === 0 ? "Revisar compra" : "Finalizar simulación"}
            <ArrowRight aria-hidden />
          </Button>
        </div>
      )}
    </div>
  );
}

export function CheckoutPreview({ variants }: { variants: Omit<CartItem, "quantity">[] }) {
  const cart = useCart();
  if (!cart?.items.length) {
    return (
      <div className="mx-auto max-w-md px-5 py-20 text-center">
        <h1 className="font-serif text-3xl text-wine">Tu bolsa está vacía</h1>
        <Link className="mt-5 inline-block text-wine underline underline-offset-4" href="/catalogo">
          Explorar el catálogo
        </Link>
      </div>
    );
  }

  const available = new Map(variants.map((variant) => [variant.variantId, variant]));
  const items: CartItem[] = [];
  for (const { variantId, productId, quantity } of cart.items) {
    const variant = available.get(variantId);
    if (!variant || variant.productId !== productId || !Number.isSafeInteger(quantity)
        || quantity < 1 || quantity > variant.maxStock) break;
    available.delete(variantId);
    items.push({ ...variant, quantity });
  }
  if (items.length !== cart.items.length) {
    return (
      <div className="mx-auto max-w-md px-5 py-20 text-center">
        <h1 className="font-serif text-3xl text-wine">Revisa tu bolsa</h1>
        <p className="my-4 text-sm text-ink-muted">Comprueba los productos y las cantidades antes de continuar.</p>
        <Button type="button" onClick={cart.openBag}>Editar bolsa</Button>
      </div>
    );
  }

  return <DeliveryPreview items={items} edit={cart.openBag} />;
}
