export interface NavItem {
  id: string;
  label: string;
  href: string;
  /** Etiqueta sutil opcional (ej. "Oferta"). */
  badge?: string;
  /** Si el destino real aún no está implementado en esta fase. */
  isUpcoming?: boolean;
  /** Resalta visualmente elementos como 50% OFF o Sale. */
  accent?: boolean;
}

export interface SocialLink {
  id: "instagram" | "tiktok";
  label: string;
  href: string;
}

export interface AnnouncementConfig {
  message: string;
  href?: string;
}

export interface HeroBannerItem {
  id: string;
  src: string;
  hoverSrc?: string;
  alt: string;
  width: number;
  height: number;
  href?: string;
  /** Cuando es true, la imagen permanece visualmente igual pero no abre ninguna página. */
  disabled?: boolean;
  /** Recorta sutilmente el margen blanco embebido en la imagen original sin deformarla. */
  trimWhiteBorder?: boolean;
  backgroundClassName: string;
}

export interface PromoCampaign {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  ctaLabel: string;
  ctaHref: string;
  imageSrc: string;
  imageAlt: string;
}

export interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageSrc: string;
  imageAlt: string;
  href: string;
}

export interface BrandValueItem {
  id: string;
  icon: "truck" | "sparkles" | "message";
  title: string;
  description: string;
}

export interface FooterLinkItem {
  label: string;
  href: string;
}

export interface FooterColumn {
  id: string;
  title: string;
  paragraphs?: string[];
  contactLinks?: {
    prefix: string;
    label: string;
    href: string;
  }[];
  links?: FooterLinkItem[];
}

export interface NewsletterConfig {
  heading: string;
  subtitle: string;
  placeholder: string;
  submitLabel: string;
  successMessage: string;
}
