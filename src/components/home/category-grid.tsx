import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { CategoryItem } from "@/types/home";

interface CategoryGridProps {
  categories: CategoryItem[];
  title?: string;
  subtitle?: string;
}

export function CategoryGrid({
  categories,
  title = "Explora por categoría",
  subtitle = "Encuentra tus esenciales de maquillaje, cuidado diario y sets listos para regalar.",
}: CategoryGridProps) {
  return (
    <section
      id="categorias"
      aria-labelledby="categories-heading"
      className="bg-white py-12 sm:py-16 lg:py-20"
    >
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-10">
        <div className="mb-8 flex flex-col gap-2 sm:mb-11 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-rose">
              Colecciones
            </p>
            <h2
              id="categories-heading"
              className="mt-1.5 font-serif text-[1.75rem] font-medium leading-tight tracking-[-0.02em] text-ink sm:text-[2.15rem]"
            >
              {title}
            </h2>
          </div>

          <p className="max-w-sm text-sm leading-relaxed text-ink-muted">
            {subtitle}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-x-3.5 gap-y-8 sm:gap-x-5 sm:gap-y-10 lg:grid-cols-3 lg:gap-x-6 lg:gap-y-11">
          {categories.map((category) => (
            <Link
              key={category.id}
              href={category.href}
              className="group block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4"
            >
              <div className="relative aspect-square w-full overflow-hidden bg-nude">
                <Image
                  src={category.imageSrc}
                  alt={category.imageAlt}
                  fill
                  sizes="(max-width: 1023px) 50vw, 33vw"
                  className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                />
              </div>

              <div className="mt-3.5 flex items-baseline justify-between gap-2">
                <div>
                  <h3 className="flex items-center gap-1.5 text-[0.98rem] font-medium tracking-[0.005em] text-ink transition-colors group-hover:text-wine sm:text-[1.04rem]">
                    <span>{category.name}</span>
                    <ArrowRight
                      className="size-4 text-wine/75 transition-transform duration-300 ease-out group-hover:translate-x-1 group-hover:text-wine"
                      strokeWidth={1.65}
                    />
                  </h3>
                  <p className="mt-0.5 text-xs text-ink-muted sm:text-[0.82rem]">
                    {category.description}
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
