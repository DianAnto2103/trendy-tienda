import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface BrandWordmarkProps {
  className?: string;
  size?: "md" | "lg";
  href?: string;
}

export function BrandWordmark({
  className,
  size = "md",
  href = "/",
}: BrandWordmarkProps) {
  return (
    <Link
      href={href}
      aria-label="Trendy — Ir al inicio"
      className={cn(
        "inline-flex rounded-sm transition-opacity hover:opacity-80 focus-visible:ring-2 focus-visible:ring-ring",
        size === "md" ? "w-[92px] sm:w-[100px]" : "w-36",
        className
      )}
    >
      <Image src="/images/trendy-logo.png" alt="Trendy" width={400} height={126} unoptimized />
    </Link>
  );
}
