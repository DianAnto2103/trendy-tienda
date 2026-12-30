import Link from "next/link";
import { NewsletterForm } from "./newsletter-form";
import { SocialLinks } from "@/components/layout/social-links";
import type { FooterColumn, FooterLinkItem, NewsletterConfig, SocialLink } from "@/types/home";

interface SiteFooterProps {
  columns: FooterColumn[];
  socialLinks: SocialLink[];
  legalLinks: FooterLinkItem[];
  newsletter?: NewsletterConfig;
}

const linkClass = "text-wine/75 underline-offset-4 transition-colors hover:text-wine hover:underline";

function FooterLink({ label, href }: FooterLinkItem) {
  return href.startsWith("/") ? (
    <Link href={href} className={linkClass}>{label}</Link>
  ) : (
    <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>{label}</a>
  );
}

export function SiteFooter({ columns, socialLinks, legalLinks, newsletter }: SiteFooterProps) {
  return (
    <footer id="contacto" className="mt-auto scroll-mt-24 bg-blush pt-[var(--section-padding)] text-wine">
      <div className="trendy-width">
        <div className="grid gap-x-7 gap-y-10 min-[750px]:grid-cols-2 min-[990px]:grid-cols-4">
          {columns.map((column) => (
            <section key={column.id} className="min-w-0 text-[13px] leading-[1.7] text-wine/75">
              <h2 className="mb-5 text-[17px] font-semibold leading-[1.3] text-wine">{column.title}</h2>
              {column.paragraphs?.map((text) => <p key={text} className="whitespace-pre-line">{text}</p>)}
              {column.contactLinks?.map((contact) => (
                <p key={contact.href} className="mt-[13px]">
                  <a href={contact.href} className="text-ink/85 underline underline-offset-4 [overflow-wrap:anywhere] hover:text-wine">
                    {contact.prefix}: {contact.label}
                  </a>
                </p>
              ))}
              {column.links && (
                <ul className="space-y-[18px]">
                  {column.links.map((link) => <li key={link.href}><FooterLink {...link} /></li>)}
                </ul>
              )}
            </section>
          ))}
        </div>
        <div className="mt-[45px] flex flex-col items-center gap-6 pb-[50px] text-center min-[750px]:flex-row min-[750px]:items-end min-[750px]:justify-between min-[750px]:text-left">
          {newsletter && <NewsletterForm config={newsletter} />}
          <SocialLinks links={socialLinks} className="gap-4 py-2" iconClassName="size-5" />
        </div>
      </div>
      <div className="border-t border-wine/10 pb-9 pt-[60px]">
        <nav aria-label="Información legal" className="trendy-width flex flex-wrap justify-center gap-x-2 gap-y-3 text-[11px] leading-[1.5] text-wine/75 min-[750px]:justify-start">
          <Link href="/" className={linkClass}>© 2026, Trendy Collection</Link>
          {legalLinks.map((link) => <span key={link.href}><span aria-hidden>· &nbsp;</span><FooterLink {...link} /></span>)}
        </nav>
      </div>
    </footer>
  );
}
