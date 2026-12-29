import Link from "next/link";
import { cn } from "@/lib/utils";

interface BrandWordmarkProps {
  className?: string;
  size?: "md" | "lg";
  href?: string;
}

/**
 * Logotipo tipográfico temporal de Trendy.
 * Se reemplazará por el activo SVG/imagen oficial cuando el negocio lo confirme.
 */
export function BrandWordmark({
  className,
  size = "md",
  href = "#inicio",
}: BrandWordmarkProps) {
  return (
    <Link
      href={href}
      aria-label="Trendy — Ir al inicio"
      className={cn(
        "font-serif font-semibold leading-none tracking-[-0.03em] text-wine transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-sm",
        size === "md" && "text-[1.65rem] sm:text-[1.85rem]",
        size === "lg" && "text-3xl sm:text-4xl",
        className
      )}
    >
      Trendy
    </Link>
  );
}
