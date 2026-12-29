"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, Search, SlidersHorizontal, X } from "lucide-react";
import { cn } from "@/lib/utils";

const sorting = [
  ["featured", "Destacados"],
  ["newest", "Más recientes"],
  ["price-asc", "Menor precio"],
  ["price-desc", "Mayor precio"],
  ["name-asc", "Nombre A–Z"],
  ["name-desc", "Nombre Z–A"],
] as const;

type Props = {
  count: number;
  categories: { name: string; slug: string }[];
};

export function CatalogControls({ categories, count }: Props) {
  const router = useRouter();
  const params = useSearchParams();
  const [open, setOpen] = useState(false);
  const facets = ["desde", "hasta", "disponibilidad"];
  const applied = facets.some((key) => params.get(key));
  const category = params.get("categoria") || "";
  const [min, max] = [params.get("desde") || "", params.get("hasta") || ""];

  function navigate(fields: Record<string, string>) {
    const updated = new URLSearchParams(params.toString());
    updated.delete("pagina");
    for (const [key, value] of Object.entries(fields)) {
      if (value) updated.set(key, value);
      else updated.delete(key);
    }
    router.push(updated.size ? `/catalogo?${updated}` : "/catalogo", { scroll: false });
  }

  return (
    <div className="mb-6 sm:mb-8">
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Categorías">
        {[{ slug: "", name: "Todos" }, ...categories].map((item) => (
          <button
            key={item.slug}
            type="button"
            aria-pressed={category === item.slug}
            onClick={() => navigate({ categoria: item.slug })}
            className={cn(
              "h-10 shrink-0 cursor-pointer rounded-full border px-4 text-sm transition-colors",
              category === item.slug ? "border-wine bg-wine text-white" : "border-border hover:border-wine hover:bg-blush"
            )}
          >
            {item.name}
          </button>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-y py-3">
        <form
          role="search"
          className="flex w-full items-center border-b pb-2 sm:w-60 sm:border-0 sm:pb-0"
          onSubmit={(event) => {
            event.preventDefault();
            navigate({ q: String(new FormData(event.currentTarget).get("q") || "").trim() });
          }}
        >
          <input type="search" name="q" defaultValue={params.get("q") || ""} className="h-9 min-w-0 flex-1 pl-1 text-base placeholder:text-ink-muted sm:text-sm" aria-label="Buscar en el catálogo" placeholder="Buscar producto o tono" />
          <button aria-label="Buscar" type="submit" className="grid size-10 cursor-pointer place-items-center text-wine"><Search className="size-5" /></button>
        </form>
        <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:gap-5">
          <span className="hidden text-sm text-ink-muted lg:block" role="status">{count} {count === 1 ? "producto" : "productos"}</span>
          <button
            className={cn("flex h-10 cursor-pointer items-center gap-2 rounded-md px-2.5 text-sm font-medium text-wine", (open || applied) && "bg-blush")}
            aria-expanded={open}
            aria-controls="filter-options"
            onClick={() => setOpen(!open)}
            type="button"
          >
            <SlidersHorizontal className="size-4" /> Filtros {applied && <span className="size-1.5 rounded-full bg-wine" />}
          </button>
          <label className="relative flex items-center gap-2 text-sm">
            <span className="hidden text-ink-muted xl:block">Ordenar por</span>
            <select
              className="h-10 max-w-full cursor-pointer appearance-none rounded-md border bg-white pl-3 pr-9 text-sm"
              defaultValue={params.get("orden") || "featured"}
              onChange={(event) => navigate({ orden: event.target.value })}
              aria-label="Ordenar por"
            >
              {sorting.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 size-4" />
          </label>
        </div>
      </div>
      <form
        id="filter-options"
        hidden={!open}
        className="bg-blush/50 px-4 py-5"
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const desde = String(data.get("desde") || "");
          const hasta = String(data.get("hasta") || "");
          const swap = Boolean(desde && hasta && Number(desde) > Number(hasta));
          navigate({ desde: swap ? hasta : desde, hasta: swap ? desde : hasta, disponibilidad: String(data.get("disponibilidad") || "") });
          setOpen(false);
        }}
      >
        <div className="grid grid-cols-2 items-end gap-3 text-sm sm:flex sm:flex-wrap">
          <label className="col-span-2 flex flex-col gap-2">
            Disponibilidad
            <select name="disponibilidad" defaultValue={params.get("disponibilidad") || ""} className="h-11 rounded-md border bg-white px-3">
              <option value="">Todas</option>
              <option value="disponible">En stock</option>
              <option value="agotado">Agotado</option>
            </select>
          </label>
          {["desde", "hasta"].map((key, i) => (
            <label key={key} className="flex min-w-0 flex-col gap-2">
              {i ? "Hasta" : "Desde"} (S/)
              <input type="number" name={key} defaultValue={i ? max : min} inputMode="decimal" min={0} step="0.01" className="h-11 min-w-0 rounded-md border bg-white px-3 sm:w-32" />
            </label>
          ))}
          <button className="h-11 cursor-pointer rounded-md bg-wine px-4 font-medium text-white hover:bg-wine-hover" type="submit">Aplicar</button>
          <button className="h-11 cursor-pointer text-wine underline underline-offset-4" type="button" onClick={(event) => { event.currentTarget.form?.reset(); navigate({ desde: "", hasta: "", disponibilidad: "" }); setOpen(false); }}>Limpiar</button>
        </div>
      </form>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="mr-auto text-xs text-ink-muted lg:hidden" aria-live="polite">{count} {count === 1 ? "producto" : "productos"}</span>
        {Object.entries({
          q: params.get("q"),
          desde: min && `Desde S/ ${min}`,
          hasta: max && `Hasta S/ ${max}`,
          disponibilidad: params.get("disponibilidad") && (params.get("disponibilidad") === "agotado" ? "Agotado" : "En stock"),
        }).map(([key, label]) => label && (
          <button type="button" key={key} className="inline-flex max-w-full cursor-pointer items-center gap-2 rounded-full bg-blush px-3 py-2 text-xs text-wine" onClick={() => navigate({ [key]: "" })} aria-label={`Quitar filtro ${label}`}>
            <span className="truncate">{label}</span><X className="size-3.5 shrink-0" />
          </button>
        ))}
      </div>
    </div>
  );
}
