import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { StoreShell } from "@/components/layout/store-shell";
import { Storefront } from "@/components/home/storefront";

export const metadata = {
  title: "Trendy Store",
  description: "Descubre ropa, calzado, juguetes y artículos de cuidado personal en Trendy Store.",
};

export default function TrendyStorePage() {
  return (
    <StoreShell>
      <section className="mx-auto grid max-w-[1440px] overflow-hidden bg-[#f0ede6] text-[#292922] md:grid-cols-[45%_55%]">
        <div className="relative z-10 self-center px-6 pt-10 text-center md:py-16 md:pl-[12%] md:text-left lg:py-24">
          <p className="text-xs font-semibold uppercase tracking-[.22em]">Trendy Store</p>
          <h1 className="mx-auto mt-4 max-w-[10em] text-balance font-serif text-[2.7rem] font-medium leading-[1.06] tracking-[-.04em] md:mx-0 lg:text-7xl">
            Tu estilo, <br /><em>paso a paso</em>
          </h1>
          <Link
            href="/catalogo?tienda=store&categoria=ropa-y-calzado"
            className="mt-7 inline-flex items-center gap-4 rounded-sm bg-[#25251f] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-wine"
          >
            Ver ropa y calzado <ArrowUpRight className="size-4" />
          </Link>
        </div>
        <div className="relative aspect-[1.65] w-full mix-blend-multiply md:aspect-auto md:min-h-[32vw]">
          <Image
            src="/images/catalog/adidas-kaptir-base-zapatos-para-mujer.jpg"
            alt="Zapatilla Adidas Kaptir Base en tonos crema"
            fill
            loading="eager"
            fetchPriority="high"
            sizes="(max-width: 767px) 100vw, (max-width: 1440px) 55vw, 800px"
            className="object-cover md:-rotate-12"
          />
        </div>
      </section>
      <Storefront store="store" />
    </StoreShell>
  );
}
