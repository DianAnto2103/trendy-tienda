"use client";

import { useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, SlidersHorizontal, X } from "lucide-react";

const sorting = [
  ["featured", "Más relevantes"],
  ["best-selling", "Más vendidos"],
  ["name-asc", "Alfabéticamente, A-Z"],
  ["name-desc", "Alfabéticamente, Z-A"],
  ["price-asc", "Precio, menor a mayor"],
  ["price-desc", "Precio, mayor a menor"],
  ["oldest", "Fecha, antiguo a reciente"],
  ["newest", "Fecha, reciente a antiguo"],
] as const;

type Props = {
  count: number;
  categories: { name: string; slug: string; store: string; matches: boolean }[];
  stock: [number, number];
};

function priceRange(data: FormData) {
  const desde = String(data.get("desde") || "");
  const hasta = String(data.get("hasta") || "");
  const swap = Boolean(desde && hasta && Number(desde) > Number(hasta));
  return { desde: swap ? hasta : desde, hasta: swap ? desde : hasta };
}

export function CatalogControls({ categories, count, stock }: Props) {
  const router = useRouter();
  const params = useSearchParams();
  const [priceOpen, setPriceOpen] = useState(false);
  const [min, max] = [params.get("desde") || "", params.get("hasta") || ""];
  const category = params.get("categoria") || "";
  const availability = params.get("disponibilidad") || "";
  const store = params.get("tienda") || "";
  const query = params.get("q") || "";

  const panel = useRef<HTMLDialogElement>(null);
  const [draftStore, setDraftStore] = useState(store);
  const [formVersion, setFormVersion] = useState(0);
  const changeStore = (tienda: string) => ({ tienda, categoria: "", coleccion: "", disponibilidad: "", desde: "", hasta: "", q: "" });
  const optionsFor = (value: string) => categories.filter((item) =>
    (!value || item.store === value) && (value !== store || item.matches)
  );
  const storeOptions = (
    <>
      <option value="">Ambas tiendas</option>
      <option value="collection">Trendy Collection</option>
      <option value="store">Trendy Store</option>
    </>
  );
  const categoryOptions = (value: string) => (
    <>
      <option value="">Todas las categorías</option>
      {optionsFor(value).map(({ slug, name }) => <option key={slug} value={slug}>{name}</option>)}
    </>
  );
  const availabilityOptions = (withCount: boolean) => (
    <>
      <option value="">Disponibilidad</option>
      <option value="disponible">En existencia{withCount ? ` (${stock[0]})` : ""}</option>
      <option value="agotado">Agotado{withCount ? ` (${stock[1]})` : ""}</option>
    </>
  );
  const sortOptions = (shop: string) => sorting.filter(([value]) => value !== "best-selling" || shop || (shop === store && category)).map(([value, label]) => <option key={value} value={value}>{label}</option>);
  const total = <span className="whitespace-nowrap" role="status">{count} {count === 1 ? "producto" : "productos"}</span>;

  function navigate(fields: Record<string, string>) {
    const updated = new URLSearchParams(params.toString());
    updated.delete("pagina");
    for (const [key, value] of Object.entries(fields)) {
      if (value) updated.set(key, value);
      else updated.delete(key);
    }
    router.push(updated.size ? `/catalogo?${updated}` : "/catalogo", { scroll: false });
  }

  const reset = () => navigate({ categoria: "", desde: "", hasta: "", disponibilidad: "", q: "", orden: "" });
  const tags = [
    { label: query, clear: () => navigate({ q: "" }) },
    { label: min && `Desde S/ ${min}`, clear: () => navigate({ desde: "" }) },
    { label: max && `Hasta S/ ${max}`, clear: () => navigate({ hasta: "" }) },
    { label: availability && (availability === "agotado" ? "Agotado" : "En existencia"), clear: () => navigate({ disponibilidad: "" }) },
  ].filter((tag) => tag.label);

  const field = "mt-2 h-11 w-full rounded-sm border border-black/30 bg-white px-3";
  const select = "h-10 w-full min-w-0 cursor-pointer appearance-none bg-transparent pr-5 hover:underline focus-visible:outline-wine";
  return (
    <div className="mb-[15px] text-sm tracking-[.4px] text-ink-muted min-[750px]:mb-[27px]">
      <div className="flex items-center justify-between min-[750px]:hidden">
        <button type="button" className="flex min-h-10 items-center gap-2.5 text-[15px] tracking-[1px] text-ink" aria-haspopup="dialog"
          onClick={() => panel.current?.showModal()}>
          <SlidersHorizontal aria-hidden className="size-4" /> Filtrar y ordenar
        </button>
        {total}
      </div>
      <dialog ref={panel} aria-label="Filtrar y ordenar"
        onClose={() => {
          setDraftStore(store);
          setFormVersion((version) => version + 1);
        }}
        className="fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-none w-[min(90vw,400px)] max-w-none bg-white text-[#121212] backdrop:bg-black/40"
        onClick={(event) => { if (event.target === event.currentTarget) panel.current?.close(); }}>
        <form key={formVersion} className="flex min-h-full flex-col"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            panel.current?.close();
            navigate({
              ...(draftStore !== store ? changeStore(draftStore) : {}),
              categoria: String(data.get("categoria") || ""),
              disponibilidad: String(data.get("disponibilidad") || ""),
              orden: String(data.get("orden") || ""),
              q: String(data.get("q") || "").trim(),
              ...priceRange(data),
            });
          }}>
          <div className="relative border-b px-12 py-4 text-center">
            <h2 className="font-semibold">Filtrar y ordenar</h2>
            <p className="mt-1 text-xs text-black/60">{total}</p>
            <button type="button" aria-label="Cerrar filtros" onClick={() => panel.current?.close()} className="absolute right-2 top-3 grid size-11 place-items-center"><X className="size-5" /></button>
          </div>
          <div className="grid gap-5 p-5">
            <label>Tienda
              <select value={draftStore} onChange={(event) => setDraftStore(event.target.value)} className={field}>{storeOptions}</select>
            </label>
            <div className="grid gap-5" key={draftStore}>
              <label>Categoría
                <select name="categoria" defaultValue={store === draftStore ? category : ""} className={field}>{categoryOptions(draftStore)}</select>
              </label>
              <label>Disponibilidad
                <select name="disponibilidad" defaultValue={store === draftStore ? availability : ""} className={field}>{availabilityOptions(false)}</select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                {["desde", "hasta"].map((key, i) => (
                  <label key={key}>{i ? "Hasta" : "Desde"} (S/)
                    <input name={key} defaultValue={store === draftStore ? (i ? max : min) : ""} type="number" inputMode="decimal" min={0} step="0.01" className={field} />
                  </label>
                ))}
              </div>
              <label>Buscar producto o tono
                <input type="search" name="q" defaultValue={store === draftStore ? query : ""} className={field} />
              </label>
            </div>
            <label>Ordenar por
              <select name="orden" defaultValue={params.get("orden") || "featured"} className={field}>{sortOptions(draftStore)}</select>
            </label>
          </div>
          <div className="sticky bottom-0 mt-auto grid grid-cols-2 gap-4 border-t bg-white p-4">
            <button type="button" className="min-h-11 underline underline-offset-4" onClick={() => { panel.current?.close(); reset(); }}>Borrar</button>
            <button type="submit" className="min-h-11 bg-wine text-white">Aplicar</button>
          </div>
        </form>
      </dialog>
      <div className="hidden min-h-10 flex-wrap items-center gap-x-5 min-[750px]:flex">
        <button type="button" aria-label="Filtrar por tienda, categoría y más" aria-haspopup="dialog"
          title="Tienda, categoría y más filtros" className="h-10 cursor-pointer text-ink/85 underline-offset-4 hover:underline"
          onClick={() => panel.current?.showModal()}>Filtrar:</button>
        <label className={"relative mr-[15px] " + (availability ? "w-[178px]" : "w-[123px]")}>
          <select className={select} value={availability} aria-label="Disponibilidad"
            onChange={(event) => navigate({ disponibilidad: event.target.value })}>
            {availabilityOptions(true)}
          </select>
          <ChevronDown className="pointer-events-none absolute right-0 top-3.5 size-3.5" />
        </label>
        <button type="button" aria-expanded={priceOpen} aria-controls="filter-price"
          className="flex min-h-10 cursor-pointer items-center gap-2 hover:underline" onClick={() => setPriceOpen(!priceOpen)}>
          Precio <ChevronDown className="size-3.5" />
        </button>
        <button type="button" aria-haspopup="dialog" className="hidden h-10 cursor-pointer items-center gap-2 hover:underline min-[1100px]:flex"
          onClick={() => panel.current?.showModal()}>Categoría <ChevronDown className="size-3.5" /></button>
        <label className="relative ml-auto flex min-w-0 items-center gap-5 min-[990px]:mr-[15px]">
          <span className="hidden shrink-0 text-ink/85 min-[990px]:inline">Ordenar por:</span>
          <select className={select + " max-w-[230px]"} value={params.get("orden") || "featured"} aria-label="Ordenar por"
            onChange={(event) => navigate({ orden: event.target.value })}>
            {sortOptions(store)}
          </select>
          <ChevronDown className="pointer-events-none absolute right-0 top-3.5 size-3.5" />
        </label>
        {total}
      </div>
      <form
        id="filter-price"
        hidden={!priceOpen}
        className="my-3 bg-blush p-4 max-[750px]:hidden"
        onSubmit={(event) => {
          event.preventDefault();
          navigate(priceRange(new FormData(event.currentTarget)));
          setPriceOpen(false);
        }}
      >
        <div className="grid grid-cols-2 items-end gap-3 sm:flex">
          {["desde", "hasta"].map((key, i) => (
            <label key={key} className="flex min-w-0 flex-col gap-2">
              {i ? "Hasta" : "Desde"} (S/)
              <input type="number" name={key} defaultValue={i ? max : min} inputMode="decimal" min={0} step="0.01" className="h-11 min-w-0 rounded-sm border bg-white px-3 sm:w-32" />
            </label>
          ))}
          <button className="h-11 cursor-pointer bg-wine px-4 text-white" type="submit">Aplicar</button>
          <button type="button" className="h-11 cursor-pointer underline" onClick={() => { navigate({ desde: "", hasta: "" }); setPriceOpen(false); }}>Restablecer</button>
        </div>
      </form>
      <div className="flex flex-wrap items-center gap-3 empty:hidden">
        {tags.map((tag, i) => (
          <button type="button" key={i} className="inline-flex max-w-full cursor-pointer items-center gap-2 rounded-full border border-black/20 px-3 py-2 text-xs" onClick={tag.clear} aria-label={`Quitar filtro ${tag.label}`}>
            <span className="truncate">{tag.label}</span><X className="size-3" />
          </button>
        ))}
        {params.has("coleccion") && tags.length > 0 && (
          <button type="button" className="min-h-10 cursor-pointer underline underline-offset-4" onClick={() => navigate(changeStore(store))}>Ver catálogo completo</button>
        )}
        {tags.length > 0 && (
          <button type="button" className="min-h-10 cursor-pointer underline underline-offset-4 max-[750px]:hidden" onClick={reset}>Eliminar todos los filtros</button>
        )}
      </div>
    </div>
  );
}
