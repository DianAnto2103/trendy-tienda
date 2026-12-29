import Link from "next/link";

export function CatalogUnavailable() {
  return (
    <section className="mx-auto max-w-xl px-6 py-20 text-center">
      <h1 className="font-serif text-3xl text-wine">
        El catálogo no está disponible por el momento
      </h1>
      <p className="mt-3 text-sm text-ink-muted">
        Vuelve a intentarlo más tarde.
      </p>
      <Link href="/maquillaje" className="mt-5 inline-block text-sm font-medium text-wine underline">
        Volver a la tienda
      </Link>
    </section>
  );
}
