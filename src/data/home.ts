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

/**
 * Datos mock exclusivos para la Fase 1 (Frontend del Home).
 * No representan precios, políticas ni información de contacto definitiva.
 * Serán reemplazados al conectar Supabase y confirmar los datos comerciales.
 */

export const ANNOUNCEMENT_CONFIG: AnnouncementConfig = {
  message: "¡Te damos la bienvenida a Trendy!",
};

export const SOCIAL_LINKS: SocialLink[] = [
  {
    id: "instagram",
    label: "Instagram de Trendy (ejemplo)",
    href: "https://www.instagram.com/",
  },
  {
    id: "tiktok",
    label: "TikTok de Trendy (ejemplo)",
    href: "https://www.tiktok.com/",
  },
];

export const PRIMARY_NAV_ITEMS: NavItem[] = [
  { id: "inicio", label: "Inicio", href: "#inicio" },
  {
    id: "catalogo",
    label: "Catálogo",
    href: "#categorias",
    isUpcoming: true,
  },
  {
    id: "best-sellers",
    label: "Best Sellers",
    href: "#campana",
    isUpcoming: true,
  },
  {
    id: "nuevos",
    label: "Nuevos productos",
    href: "#campana",
    isUpcoming: true,
  },
  { id: "sets", label: "Sets", href: "#categorias" },
  {
    id: "sale",
    label: "Sale",
    href: "#categorias",
    accent: true,
    isUpcoming: true,
  },
  {
    id: "50-off",
    label: "50% OFF",
    href: "#categorias",
    badge: "Promo",
    accent: true,
    isUpcoming: true,
  },
  { id: "contacto", label: "Contacto", href: "#contacto" },
];

/**
 * Navegación del menú lateral desde la portada `/` hacia la tienda `/maquillaje`.
 */
export const ENTRY_NAV_ITEMS: NavItem[] = [
  { id: "inicio", label: "Inicio", href: "/" },
  {
    id: "catalogo",
    label: "Catálogo",
    href: "/maquillaje#categorias",
    isUpcoming: true,
  },
  {
    id: "best-sellers",
    label: "Best Sellers",
    href: "/maquillaje#campana",
    isUpcoming: true,
  },
  {
    id: "nuevos",
    label: "Nuevos productos",
    href: "/maquillaje#campana",
    isUpcoming: true,
  },
  { id: "sets", label: "Sets", href: "/maquillaje#categorias" },
  {
    id: "sale",
    label: "Sale",
    href: "/maquillaje#categorias",
    accent: true,
    isUpcoming: true,
  },
  {
    id: "50-off",
    label: "50% OFF",
    href: "/maquillaje#categorias",
    badge: "Promo",
    accent: true,
    isUpcoming: true,
  },
  { id: "contacto", label: "Contacto", href: "/maquillaje#contacto" },
];

export const SEARCH_SUGGESTIONS: string[] = [
  "Labios",
  "Rostro",
  "Ojos",
  "Sets",
  "Accesorios",
  "Cuidado",
];

/**
 * Banners de la pantalla inicial `/`:
 * - Banner 1 (rosa TRENDY): ingresa a `/maquillaje`.
 * - Banner 2 (negra TRENDY STORE): visualmente idéntica, sin acción por ahora.
 */
export const ENTRY_HERO_BANNERS: [HeroBannerItem, HeroBannerItem] = [
  {
    id: "entry-maquillaje",
    src: "/images/hero/trendy_home_banner_1.png",
    alt: "Ingresar a Trendy — Tienda de maquillaje y productos de belleza",
    width: 640,
    height: 645,
    href: "/maquillaje",
    trimWhiteBorder: true,
    backgroundClassName: "bg-[#f47b8c]",
  },
  {
    id: "entry-trendy-store",
    src: "/images/hero/trendy_home_banner_2.png",
    alt: "Trendy Store",
    width: 645,
    height: 645,
    disabled: true,
    trimWhiteBorder: true,
    backgroundClassName: "bg-[#141414]",
  },
];

/**
 * Dos banners originales obligatorios dentro de `/maquillaje`.
 * Se renderizan de forma independiente conservando su proporción cuadrada original.
 */
export const HERO_BANNERS: [HeroBannerItem, HeroBannerItem] = [
  {
    id: "hero-editorial",
    src: "/images/hero/trendy_home_banner_1.png",
    alt: "Selección de maquillaje Trendy sobre fondo rosa coral",
    width: 640,
    height: 645,
    href: "#categorias",
    trimWhiteBorder: true,
    backgroundClassName: "bg-[#f47b8c]",
  },
  {
    id: "hero-brand",
    src: "/images/hero/trendy_home_banner_2.png",
    alt: "Trendy Store",
    width: 645,
    height: 645,
    disabled: true,
    trimWhiteBorder: true,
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
  ctaLabel: "Explorar categorías",
  ctaHref: "#categorias",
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
    href: "#categorias",
  },
  {
    id: "rostro",
    name: "Rostro",
    slug: "rostro",
    description: "Bases, correctores y rubores",
    imageSrc: "/images/categories/rostro.jpg",
    imageAlt: "Corrector y base líquida en tono nude sobre fondo suave",
    href: "#categorias",
  },
  {
    id: "ojos",
    name: "Ojos",
    slug: "ojos",
    description: "Máscaras, rizador y definición",
    imageSrc: "/images/categories/ojos.jpg",
    imageAlt: "Rizador de pestañas y máscara minimalista sobre fondo neutro",
    href: "#categorias",
  },
  {
    id: "sets",
    name: "Sets",
    slug: "sets",
    description: "Combos curados y regalos",
    imageSrc: "/images/categories/sets.jpg",
    imageAlt: "Caja de regalo rosa pastel con set de maquillaje Trendy",
    href: "#categorias",
  },
  {
    id: "accesorios",
    name: "Accesorios",
    slug: "accesorios",
    description: "Brochas, esponjas y herramientas",
    imageSrc: "/images/categories/accesorios.jpg",
    imageAlt: "Set de brochas minimalistas y esponja rosa suave",
    href: "#categorias",
  },
  {
    id: "cuidado",
    name: "Cuidado",
    slug: "cuidado",
    description: "Sérums e hidratación diaria",
    imageSrc: "/images/categories/cuidado.jpg",
    imageAlt: "Sérum facial en frasco esmerilado y crema minimalista",
    href: "#categorias",
  },
];

export const BRAND_VALUES: BrandValueItem[] = [
  {
    id: "envios",
    icon: "truck",
    title: "Envíos a todo el país",
    description: "Cobertura a domicilio y agencia (tarifas de ejemplo por confirmar).",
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

/**
 * Contenido ilustrativo para las 4 columnas del footer.
 * Datos de contacto, envíos y legales son de ejemplo hasta confirmación oficial.
 */
export const FOOTER_COLUMNS: FooterColumn[] = [
  {
    id: "sobre-trendy",
    title: "Sobre Trendy",
    paragraphs: [
      "Tu destino para descubrir maquillaje, cuidado personal y sets diseñados para realzar tu estilo todos los días.",
      "Encuentra favoritos virales y esenciales atemporales en una experiencia simple y elegante.",
    ],
  },
  {
    id: "atencion-cliente",
    title: "Atención al cliente",
    paragraphs: ["¿Tienes dudas sobre tonos o tu pedido? Estamos para ayudarte."],
    contactLinks: [
      {
        prefix: "WhatsApp:",
        label: "+51 900 000 000 (ejemplo)",
        href: "#contacto",
      },
      {
        prefix: "Correo:",
        label: "hola@trendy-ejemplo.pe",
        href: "mailto:hola@trendy-ejemplo.pe",
      },
    ],
  },
  {
    id: "envios-entregas",
    title: "Envíos y entregas",
    paragraphs: [
      "Realizamos envíos a Lima y provincias (modalidades por confirmar).",
      "Información referencial: delivery motorizado y couriers nacionales.",
      "Las tarifas y condiciones de envío gratis se confirmarán próximamente.",
    ],
  },
  {
    id: "informacion-legal",
    title: "Información legal",
    links: [
      { label: "Términos y condiciones", href: "#contacto" },
      { label: "Cambios y devoluciones", href: "#contacto" },
      { label: "Política de privacidad", href: "#contacto" },
      { label: "Política de envíos", href: "#contacto" },
      { label: "Libro de reclamaciones", href: "#contacto" },
    ],
  },
];

export const NEWSLETTER_CONFIG: NewsletterConfig = {
  heading: "¡Únete al universo Trendy!",
  subtitle: "Recibe novedades, lanzamientos y acceso anticipado a nuestras campañas.",
  placeholder: "Correo electrónico",
  submitLabel: "Suscribirme al boletín",
  successMessage:
    "¡Gracias por registrarte! Esta suscripción es una demostración visual.",
};

export const FOOTER_LEGAL_LINKS: FooterLinkItem[] = [
  { label: "Política de privacidad", href: "#contacto" },
  { label: "Términos del servicio", href: "#contacto" },
  { label: "Política de envíos", href: "#contacto" },
  { label: "Contacto", href: "#contacto" },
];
