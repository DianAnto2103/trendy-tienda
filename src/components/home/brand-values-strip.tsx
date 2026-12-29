import { MessageCircleHeart, Sparkles, Truck } from "lucide-react";
import type { BrandValueItem } from "@/types/home";

interface BrandValuesStripProps {
  items: BrandValueItem[];
}

function ValueIcon({ icon }: { icon: BrandValueItem["icon"] }) {
  switch (icon) {
    case "truck":
      return <Truck className="size-5 text-wine" strokeWidth={1.5} />;
    case "sparkles":
      return <Sparkles className="size-5 text-wine" strokeWidth={1.5} />;
    case "message":
      return <MessageCircleHeart className="size-5 text-wine" strokeWidth={1.5} />;
  }
}

export function BrandValuesStrip({ items }: BrandValuesStripProps) {
  return (
    <section
      aria-label="Beneficios de comprar en Trendy"
      className="border-t border-border/80 bg-white py-10 sm:py-12"
    >
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-10">
          {items.map((item) => (
            <div key={item.id} className="flex items-start gap-4">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-blush">
                <ValueIcon icon={item.icon} />
              </div>
              <div>
                <h3 className="text-sm font-medium text-ink">{item.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted sm:text-[0.82rem]">
                  {item.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
