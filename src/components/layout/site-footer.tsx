import Link from "next/link";
import { BrandWordmark } from "@/components/layout/brand-wordmark";
import { SocialLinks } from "@/components/layout/social-links";
import type { FooterColumn, FooterLinkItem, NewsletterConfig, SocialLink } from "@/types/home";

interface SiteFooterProps {
  columns: FooterColumn[];
  socialLinks: SocialLink[];
  legalLinks: FooterLinkItem[];
  newsletter?: NewsletterConfig;
}

const linkClass = "text-ink-muted underline-offset-4 transition-colors hover:text-wine hover:underline";

function FooterLink({ label, href }: FooterLinkItem) {
  return href.startsWith("/") ? (
    <Link href={href} className={linkClass}>{label}</Link>
  ) : (
    <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>{label}</a>
  );
}

export function SiteFooter({ columns, socialLinks, legalLinks }: SiteFooterProps) {
  return (
    <footer id="contacto" className="mt-auto scroll-mt-24 border-t border-border bg-blush">
      <div className="mx-auto max-w-[1360px] px-5 sm:px-6 lg:px-10">
        <div className="grid gap-x-8 gap-y-9 py-12 sm:grid-cols-2 lg:grid-cols-[.95fr_.8fr_1.35fr_1fr] lg:py-16">
          <div className="space-y-5">
            <BrandWordmark size="lg" href="/" />
            <SocialLinks links={socialLinks} className="-ml-1" iconClassName="size-5" />
          </div>
          {columns.map((column) => (
            <section key={column.id} className="min-w-0 space-y-3.5 text-sm leading-relaxed text-ink-muted">
              <h2 className="font-serif text-lg font-medium text-wine">{column.title}</h2>
              {column.paragraphs?.map((text) => <p key={text} className="max-w-xs">{text}</p>)}
              {column.contactLinks ? (
                <ul className="space-y-3">
                  {column.contactLinks.map((contact) => (
                    <li key={contact.prefix} className="flex flex-col">
                      <span className="font-medium text-ink">{contact.prefix}</span>
                      <a
                        href={contact.href}
                        className="w-fit [overflow-wrap:anywhere] underline decoration-wine/30 underline-offset-4 hover:text-wine hover:decoration-wine"
                      >
                        {contact.label}
                      </a>
                    </li>
                  ))}
                </ul>
              ) : null}
              {column.links ? (
                <ul className="space-y-2.5">
                  {column.links.map((link) => (
                    <li key={link.href}><FooterLink {...link} /></li>
                  ))}
                </ul>
              ) : null}
            </section>
          ))}
        </div>
        <div className="flex flex-col gap-4 border-t border-border py-6 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between">
          <span>© Trendy Collection</span>
          <nav aria-label="Información legal" className="flex flex-wrap items-center gap-x-5 gap-y-3">
            {legalLinks.map((link) => <FooterLink key={link.href} {...link} />)}
          </nav>
        </div>
      </div>
    </footer>
  );
}
