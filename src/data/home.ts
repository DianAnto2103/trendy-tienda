import type {
  AnnouncementConfig,
  BrandValueItem,
  CategoryItem,
  FooterColumn,
  FooterLinkItem,
  HeroBannerItem,
  NavItem,
  NewsletterConfig,
  PromoCampaign,
  SocialLink,
} from "@/types/home";

export const ANNOUNCEMENT_CONFIG: AnnouncementConfig = {
  message: "¡Te damos la bienvenida a Trendy!",
};

export const SOCIAL_LINKS: SocialLink[] = [
  {
    id: "instagram",
    label: "Instagram de Trendy",
    href: "https://www.instagram.com/trendycollection.pe/",
  },
  {
    id: "tiktok",
    label: "TikTok de Trendy",
    href: "https://www.tiktok.com/@trendycollection.pe",
  },
];

export const ENTRY_NAV_ITEMS: NavItem[] = [
  { id: "collection", label: "Trendy Collection", href: "/maquillaje" },
  { id: "store", label: "Trendy Store", href: "/store" },
  { id: "catalogo-collection", label: "Catálogo Trendy Collection", href: "/catalogo?tienda=collection" },
  { id: "catalogo-store", label: "Catálogo Trendy Store", href: "/catalogo?tienda=store" },
  { id: "catalogo", label: "Todo el catálogo", href: "/catalogo" },
  { id: "nuevos", label: "Novedades", href: "/catalogo?tienda=collection&coleccion=nuevos-productos" },
  { id: "best-sellers", label: "Best Sellers", href: "/catalogo?tienda=collection&coleccion=best-sellers" },
  { id: "sets", label: "Sets", href: "/catalogo?tienda=collection&coleccion=sets" },
  { id: "sale", label: "Sale", href: "/catalogo?tienda=collection&coleccion=sale", accent: true },
  { id: "50-off", label: "50% OFF", href: "/catalogo?tienda=collection&coleccion=50-off", accent: true },
  { id: "contacto", label: "Contacto", href: "/maquillaje#contacto" },
];

export const SEARCH_SUGGESTIONS = ["Labios", "Rostro", "Skincare", "Fragancias", "Calzado"];

export const ENTRY_HERO_BANNERS: [HeroBannerItem, HeroBannerItem] = [
  {
    id: "entry-maquillaje",
    src: "/images/shopify/TRENDY_COVER.jpg",
    hoverSrc: "/images/shopify/TRENDY_COVER_2.jpg",
    alt: "Ingresar a Trendy Collection",
    width: 2000,
    height: 2000,
    href: "/maquillaje",
    backgroundClassName: "bg-[#f47b8c]",
  },
  {
    id: "entry-trendy-store",
    src: "/images/shopify/TRENDY_STORE_COVER.jpg",
    hoverSrc: "/images/shopify/TRENDY_STORE_COVER_2.jpg",
    alt: "Ingresar a Trendy Store",
    width: 2000,
    height: 2000,
    href: "/store",
    backgroundClassName: "bg-[#141414]",
  },
];

/**
 * Campaña promocional principal reutilizable.
 * Cambiar este objeto permite actualizar la campaña visual sin tocar componentes.
 */
export const PROMO_CAMPAIGN: PromoCampaign = {
  id: "esenciales-de-temporada",
  eyebrow: "Selección destacada",
  title: "Tu ritual beauty, elevado a otro nivel",
  description:
    "Texturas aterciopeladas, tonos versátiles y fórmulas de alto brillo pensadas para acompañarte en cada ocasión.",
  ctaLabel: "Explorar catálogo",
  ctaHref: "/catalogo",
  imageSrc: "/images/campaigns/beauty-essentials.jpg",
  imageAlt:
    "Cosméticos elegantes de Trendy en tonos rosa suave, nude y vino sobre pedestal claro",
};

export const CATEGORIES: CategoryItem[] = [
  {
    id: "labios",
    name: "Labios",
    slug: "labios",
    description: "Glosses, tintas y labiales",
    imageSrc: "/images/categories/labios.jpg",
    imageAlt: "Gloss labial en tono rosa berry sobre fondo nude suave",
    href: "/catalogo?categoria=labios",
  },
  {
    id: "rostro",
    name: "Rostro",
    slug: "rostro",
    description: "Bases, correctores y rubores",
    imageSrc: "/images/categories/rostro.jpg",
    imageAlt: "Corrector y base líquida en tono nude sobre fondo suave",
    href: "/catalogo?categoria=rostro",
  },
  {
    id: "ojos",
    name: "Ojos",
    slug: "ojos",
    description: "Máscaras, rizador y definición",
    imageSrc: "/images/categories/ojos.jpg",
    imageAlt: "Rizador de pestañas y máscara minimalista sobre fondo neutro",
    href: "/catalogo?categoria=ojos",
  },
  {
    id: "sets",
    name: "Sets",
    slug: "sets",
    description: "Combos curados y regalos",
    imageSrc: "/images/categories/sets.jpg",
    imageAlt: "Caja de regalo rosa pastel con set de maquillaje Trendy",
    href: "/catalogo?categoria=sets",
  },
  {
    id: "accesorios",
    name: "Accesorios",
    slug: "accesorios",
    description: "Brochas, esponjas y herramientas",
    imageSrc: "/images/categories/accesorios.jpg",
    imageAlt: "Set de brochas minimalistas y esponja rosa suave",
    href: "/catalogo?categoria=accesorios",
  },
  {
    id: "cuidado",
    name: "Cuidado",
    slug: "cuidado",
    description: "Sérums e hidratación diaria",
    imageSrc: "/images/categories/cuidado.jpg",
    imageAlt: "Sérum facial en frasco esmerilado y crema minimalista",
    href: "/catalogo?categoria=cuidado",
  },
];

export const BRAND_VALUES: BrandValueItem[] = [
  {
    id: "envios",
    icon: "truck",
    title: "Envíos a todo el país",
    description: "Entregas en Lima y envíos a provincias.",
  },
  {
    id: "curaduria",
    icon: "sparkles",
    title: "Selección curada",
    description: "Productos de maquillaje y belleza elegidos con foco en calidad y estilo.",
  },
  {
    id: "asesoria",
    icon: "message",
    title: "Atención cercana",
    description: "Te acompañamos a elegir los tonos ideales para tu rutina.",
  },
];

const shopUrl = "https://trendy-collection-1mk859qi.myshopify.com";

export const FOOTER_COLUMNS: FooterColumn[] = [
  {
    id: "explorar",
    title: "Explora",
    links: [
      { label: "Trendy Collection", href: "/maquillaje" },
      { label: "Trendy Store", href: "/store" },
      { label: "Todo el catálogo", href: "/catalogo" },
    ],
  },
  {
    id: "atencion",
    title: "Atención al cliente",
    contactLinks: [
      { prefix: "WhatsApp", label: "+51 932 393 368", href: "https://wa.me/51932393368" },
      { prefix: "Correo", label: "trendycollectionpe@gmail.com", href: "mailto:trendycollectionpe@gmail.com" },
    ],
  },
  {
    id: "envios",
    title: "Envíos y entregas",
    paragraphs: ["Entregas en Lima por motorizado y envíos a provincias con Olva y Shalom."],
    links: [
      { label: "Política de envíos", href: shopUrl + "/policies/shipping-policy" },
      { label: "Cambios y devoluciones", href: shopUrl + "/policies/refund-policy" },
    ],
  },
];

export const NEWSLETTER_CONFIG: NewsletterConfig = {
  heading: "¡Únete al universo Trendy!",
  subtitle: "Recibe novedades, lanzamientos y acceso anticipado a nuestras campañas.",
  placeholder: "Correo electrónico",
  submitLabel: "Suscribirme al boletín",
  successMessage: "Esta suscripción es una demostración visual.",
};

export const FOOTER_LEGAL_LINKS: FooterLinkItem[] = [
  { label: "Privacidad", href: shopUrl + "/policies/privacy-policy" },
  { label: "Términos y condiciones", href: shopUrl + "/policies/terms-of-service" },
  { label: "Libro de reclamaciones", href: shopUrl + "/apps/consumidor/libro-de-reclamaciones" },
];
