import type { ReactNode } from "react";
import Link from "next/link";
import { BrandWordmark } from "@/components/layout/brand-wordmark";

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: AuthShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b border-border/80 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 sm:h-[68px] sm:px-6 lg:px-10">
          <Link
            href="/maquillaje"
            className="text-xs font-medium tracking-wide text-ink-muted transition-colors hover:text-wine"
          >
            ← Volver a la tienda
          </Link>
          <BrandWordmark href="/maquillaje" />
          <div className="w-24" aria-hidden="true" />
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6">
        <div className="w-full max-w-md rounded-lg border border-border bg-white p-6 shadow-xs sm:p-8">
          <div className="mb-6 text-center">
            <h1 className="font-serif text-2xl font-medium tracking-tight text-wine sm:text-3xl">
              {title}
            </h1>
            <p className="mt-2 text-sm text-ink-muted">{subtitle}</p>
          </div>

          {children}

          {footer ? (
            <div className="mt-6 border-t border-border/80 pt-5 text-center text-sm text-ink-muted">
              {footer}
            </div>
          ) : null}
        </div>
      </main>
    </div>
  );
}
