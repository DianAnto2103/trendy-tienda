import { Check } from "lucide-react";
import { hasAttributes, type ProductAttributes } from "@/features/catalog/attributes";

function Chips({ items }: { items: string[] }) {
  return (
    <ul className="mt-2 flex flex-wrap gap-2">
      {items.map((item) => (
        <li key={item} className="rounded-full border border-border bg-nude/60 px-3 py-1 text-xs text-ink">
          {item}
        </li>
      ))}
    </ul>
  );
}

export function ProductAttributesPanel({ attributes }: { attributes?: ProductAttributes | null }) {
  if (!attributes || !hasAttributes(attributes)) return null;

  const facts = [
    ["Acabado", attributes.finish],
    ["Cobertura", attributes.coverage],
    ["Contenido", attributes.size],
  ].filter((fact): fact is [string, string] => Boolean(fact[1]));

  return (
    <section aria-labelledby="product-features-heading" className="mt-7 border-t pt-6">
      <h2 id="product-features-heading" className="text-lg font-semibold text-ink">
        Características
      </h2>

      {facts.length > 0 ? (
        <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {facts.map(([label, value]) => (
            <div key={label} className="rounded-md bg-blush/60 px-3 py-2.5">
              <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-muted">{label}</dt>
              <dd className="mt-0.5 text-sm font-medium text-wine">{value}</dd>
            </div>
          ))}
        </dl>
      ) : null}

      {attributes.skinTypes?.length ? (
        <div className="mt-5">
          <h3 className="text-sm font-medium text-ink">Ideal para</h3>
          <Chips items={attributes.skinTypes} />
        </div>
      ) : null}

      {attributes.benefits?.length ? (
        <div className="mt-5">
          <h3 className="text-sm font-medium text-ink">Beneficios</h3>
          <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
            {attributes.benefits.map((benefit) => (
              <li key={benefit} className="flex items-center gap-2 text-sm text-ink-muted">
                <Check aria-hidden className="size-4 shrink-0 text-wine" strokeWidth={2} />
                {benefit}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {attributes.certifications?.length ? (
        <div className="mt-5">
          <h3 className="text-sm font-medium text-ink">Sellos</h3>
          <Chips items={attributes.certifications} />
        </div>
      ) : null}

      {attributes.howToUse ? (
        <details className="group mt-5 border-t pt-4">
          <summary className="cursor-pointer list-none text-sm font-medium text-ink marker:hidden">
            Modo de uso
          </summary>
          <p className="mt-2 whitespace-pre-line break-words text-sm leading-7 text-ink-muted">{attributes.howToUse}</p>
        </details>
      ) : null}

      {attributes.ingredients ? (
        <details className="group mt-3 border-t pt-4">
          <summary className="cursor-pointer list-none text-sm font-medium text-ink marker:hidden">
            Ingredientes
          </summary>
          <p className="mt-2 whitespace-pre-line break-words text-xs leading-6 text-ink-muted">{attributes.ingredients}</p>
        </details>
      ) : null}
    </section>
  );
}
