import Link from "next/link";
import { NewsletterForm } from "@/components/layout/newsletter-form";
import { SocialLinks } from "@/components/layout/social-links";
import type {
  FooterColumn,
  FooterLinkItem,
  NewsletterConfig,
  SocialLink,
} from "@/types/home";

interface SiteFooterProps {
  columns: FooterColumn[];
  newsletter: NewsletterConfig;
  socialLinks: SocialLink[];
  legalLinks: FooterLinkItem[];
}

export function SiteFooter({
  columns,
  newsletter,
  socialLinks,
  legalLinks,
}: SiteFooterProps) {
  return (
    <footer id="contacto" className="mt-auto bg-blush border-t border-border">
      {/* Cuatro columnas principales */}
      <div className="mx-auto max-w-[1360px] px-5 pt-14 pb-12 sm:px-6 lg:px-10 lg:pt-16">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-12">
          {columns.map((column) => (
            <div key={column.id} className="space-y-3.5">
              <h2 className="font-serif text-[1.08rem] font-semibold tracking-[-0.01em] text-wine">
                {column.title}
              </h2>

              {column.paragraphs?.map((text, index) => (
                <p
                  key={index}
                  className="text-sm leading-relaxed text-ink-muted"
                >
                  {text}
                </p>
              ))}

              {column.contactLinks ? (
                <ul className="space-y-2 pt-1 text-sm text-ink-muted">
                  {column.contactLinks.map((contact) => (
                    <li key={contact.prefix}>
                      <span className="font-medium text-foreground">
                        {contact.prefix}{" "}
                      </span>
                      <a
                        href={contact.href}
                        className="underline decoration-wine/35 underline-offset-4 transition-colors hover:text-wine hover:decoration-wine"
                      >
                        {contact.label}
                      </a>
                    </li>
                  ))}
                </ul>
              ) : null}

              {column.links ? (
                <ul className="space-y-2.5 text-sm">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        href={link.href}
                        className="text-ink-muted transition-colors hover:text-wine hover:underline hover:underline-offset-4"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ))}
        </div>

        {/* Newsletter y redes sociales */}
        <div className="mt-14 flex flex-col gap-8 sm:flex-row sm:items-end sm:justify-between">
          <NewsletterForm config={newsletter} />

          <div className="flex flex-col gap-2 sm:items-end">
            <span className="text-xs font-medium uppercase tracking-[0.1em] text-ink-muted">
              Síguenos
            </span>
            <SocialLinks links={socialLinks} iconClassName="size-[20px]" />
          </div>
        </div>
      </div>

      {/* Barra inferior de copyright */}
      <div className="border-t border-border/90">
        <div className="mx-auto flex max-w-[1360px] flex-col gap-3 px-5 py-6 text-xs text-ink-muted sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-10">
          <p>© 2026 Trendy. Todos los derechos reservados.</p>

          <nav
            aria-label="Enlaces legales"
            className="flex flex-wrap items-center gap-x-5 gap-y-2"
          >
            {legalLinks.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className="transition-colors hover:text-wine"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}
