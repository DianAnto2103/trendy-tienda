# Requisitos del Sistema — TRENDY

> **Estado:** Borrador inicial (Fase 0).  
> **Leyenda de estado:**
> - `CONFIRMADO` — Expresamente solicitado en la definición inicial.
> - `PROPUESTO` — Recomendación técnica/funcional sujeta a validación.
> - `PENDIENTE DE CONFIRMACIÓN` — Falta definición comercial o de diseño del negocio.
> - `FUTURA ETAPA` — Fuera del MVP inicial; considerar extensibilidad.

---

## 1. Requisitos Funcionales (RF)

### A. Catálogo y navegación
| ID | Requisito | Estado | Criterio de aceptación inicial |
| --- | --- | --- | --- |
| RF-01 | Visualizar página de inicio con acceso a categorías y productos destacados. | `CONFIRMADO` | Carga responsive en móvil y escritorio con jerarquía visual clara y navegación funcional. |
| RF-02 | Explorar listado de productos y navegar por categorías. | `CONFIRMADO` | Solo se muestran productos activos; la navegación por categoría actualiza la URL y filtra los resultados. |
| RF-03 | Buscar productos por nombre/palabra clave. | `CONFIRMADO` | La búsqueda devuelve coincidencias relevantes y maneja correctamente el estado "sin resultados". |
| RF-04 | Filtrar productos (categoría, rango de precio, disponibilidad, etc.). | `CONFIRMADO` | Los filtros son combinables; los criterios exactos (marca, acabado, tipo de piel, tono) quedan `PENDIENTE DE CONFIRMACIÓN`. |
| RF-05 | Ordenar productos (novedades, precio menor/mayor, etc.). | `PROPUESTO` | Permite ordenar el catálogo sin recargar innecesariamente y preservando filtros activos. |

### B. Ficha de producto y variantes
| ID | Requisito | Estado | Criterio de aceptación inicial |
| --- | --- | --- | --- |
| RF-06 | Mostrar ficha detallada con nombre, descripción, fotografías, precio y disponibilidad. | `CONFIRMADO` | Renderizado SSR/Server Component con SEO básico (`metadata`) y estado de stock claro. |
| RF-07 | Permitir seleccionar tonos, presentaciones o variantes de un producto. | `CONFIRMADO` | Al cambiar la variante se actualizan disponibilidad, precio (si varía) e imagen asociada (si existe). |
| RF-08 | Impedir agregar al carrito variantes agotadas o cantidades superiores al stock disponible. | `CONFIRMADO` | Botón deshabilitado o validación clara cuando el stock es 0 o insuficiente. |

### C. Bolsa de compras
| ID | Requisito | Estado | Criterio de aceptación inicial |
| --- | --- | --- | --- |
| RF-09 | Agregar productos/variantes a la bolsa de compras. | `CONFIRMADO` | Mantiene el estado entre vistas y muestra feedback visual inmediato. |
| RF-10 | Incrementar, disminuir o eliminar ítems de la bolsa y visualizar el subtotal. | `CONFIRMADO` | Actualización inmediata del subtotal respetando límites de stock; manejo de bolsa vacía. |
| RF-11 | Persistir la bolsa entre recargas del navegador. | `PROPUESTO` | Al recargar la página se conserva la selección de la bolsa (mecanismo exacto por definir en `DECISIONS.md`). |

### D. Checkout y envío
| ID | Requisito | Estado | Criterio de aceptación inicial |
| --- | --- | --- | --- |
| RF-12 | Completar datos de contacto y dirección de envío en checkout. | `CONFIRMADO` | Validación en cliente y servidor con mensajes claros por campo. |
| RF-13 | Recalcular subtotal, envío, descuentos (si aplican) y total únicamente en el servidor. | `CONFIRMADO` | Cualquier manipulación de precios/totales desde el cliente es ignorada por el backend. |
| RF-14 | Definir tarifas y zonas de envío (o recojo en tienda). | `PENDIENTE DE CONFIRMACIÓN` | Falta confirmación de cobertura, costos y reglas de envío gratis. |
| RF-15 | Compra como invitado vs. registro obligatorio. | `PENDIENTE DE CONFIRMACIÓN` | Por definir si el usuario debe crear cuenta antes de pagar. |
| RF-16 | Emisión/solicitud de comprobante (boleta/factura) y tipo de documento. | `PENDIENTE DE CONFIRMACIÓN` | Por definir campos fiscales obligatorios en checkout. |

### E. Pagos con Culqi
| ID | Requisito | Estado | Criterio de aceptación inicial |
| --- | --- | --- | --- |
| RF-17 | Integrar pagos mediante Culqi iniciando en entorno de pruebas. | `CONFIRMADO` | Flujo completo de pago exitoso, rechazado y error de red en sandbox sin credenciales de producción. |
| RF-18 | Verificar la transacción y confirmar el pago mediante mecanismos oficiales de Culqi (servidor/webhook). | `CONFIRMADO` | El estado `paid` del pedido solo se asigna tras verificación server-side. |
| RF-19 | Garantizar idempotencia en webhooks y confirmación de pagos. | `PROPUESTO` | Reintentos del mismo evento no duplican cobros ni descuentan stock dos veces. |
| RF-20 | Métodos exactos de pago en Culqi (tarjeta, Yape, PagoEfectivo, cuotas). | `PENDIENTE DE CONFIRMACIÓN` | Por confirmar con el titular de la cuenta Culqi. |
| RF-21 | No almacenar datos sensibles de tarjetas en nuestra base de datos ni logs. | `CONFIRMADO` | Solo se guardan identificadores de referencia de Culqi y estado del pago. |

### F. Pedidos
| ID | Requisito | Estado | Criterio de aceptación inicial |
| --- | --- | --- | --- |
| RF-22 | Generar un número/código de pedido único y guardar snapshot de los ítems comprados. | `CONFIRMADO` | Cambios futuros de precio/nombre en el catálogo no alteran pedidos históricos. |
| RF-23 | Permitir a los clientes consultar el estado de sus pedidos. | `CONFIRMADO` | El mecanismo de consulta (código + correo vs. cuenta autenticada) queda `PENDIENTE DE CONFIRMACIÓN`. |
| RF-24 | Enviar notificaciones automáticas por correo/WhatsApp al cambiar el estado del pedido. | `PENDIENTE DE CONFIRMACIÓN` | Definir proveedor de correo/canal en fases posteriores. |

### G. Panel administrativo
| ID | Requisito | Estado | Criterio de aceptación inicial |
| --- | --- | --- | --- |
| RF-25 | Autenticar usuarios administrativos y bloquear acceso no autorizado a `/admin`. | `CONFIRMADO` | Redirección/bloqueo server-side + políticas RLS verificadas. |
| RF-26 | Gestionar productos (crear, editar, activar/desactivar, imágenes). | `CONFIRMADO` | Subida segura a Supabase Storage y validación server-side. |
| RF-27 | Gestionar categorías. | `CONFIRMADO` | CRUD completo evitando slugs duplicados y borrados huérfanos. |
| RF-28 | Gestionar variantes/tonos e inventario por variante. | `CONFIRMADO` | Actualización de stock sin permitir valores negativos. |
| RF-29 | Listar pedidos, ver detalle y actualizar estados de cumplimiento/envío. | `CONFIRMADO` | Trazabilidad de cambios de estado y filtros por estado/fecha. |
| RF-30 | Roles múltiples (ej. superadmin vs. staff/operador) y permisos granulares. | `PENDIENTE DE CONFIRMACIÓN` | Por definir si el negocio necesita más de un rol administrativo. |

### H. Funcionalidades de futuras etapas
| ID | Requisito | Estado |
| --- | --- | --- |
| RF-31 | Cupones y promociones automáticas. | `FUTURA ETAPA` |
| RF-32 | Lista de deseos / favoritos. | `FUTURA ETAPA` |
| RF-33 | Reseñas y calificaciones de clientes. | `FUTURA ETAPA` |
| RF-34 | Kits, combos y recomendaciones cruzadas. | `FUTURA ETAPA` |
| RF-35 | Facturación electrónica integrada. | `FUTURA ETAPA` |

---

## 2. Requisitos No Funcionales (RNF)

| ID | Categoría | Requisito |
| --- | --- | --- |
| RNF-01 | Seguridad | Claves secretas solo en servidor; `.env.local` fuera de Git; RLS habilitado en todas las tablas; validación cliente y servidor; precios calculados solo en servidor. |
| RNF-02 | Rendimiento | Priorizar Server Components, optimización de imágenes con `next/image`, y caching selectivo con `use cache` (`cacheComponents: true`). Metas numéricas (LCP, CLS, INP): `PENDIENTE DE CONFIRMACIÓN`. |
| RNF-03 | Responsive | Diseño mobile-first funcional desde pantallas de 360px hasta escritorio amplio. |
| RNF-04 | Accesibilidad | Contraste adecuado, navegación por teclado, etiquetas semánticas, `aria-*` en controles interactivos y `alt` descriptivo en imágenes de producto. |
| RNF-05 | SEO | Metadatos dinámicos por página/producto, URLs limpias con `slug`, sitemap y `robots.txt` en Fase 6; redirecciones 301 desde Shopify si se proveen URLs antiguas. |
| RNF-06 | Mantenibilidad | TypeScript estricto, ESLint sin errores, arquitectura modular por features, documentación sincronizada y pruebas unitarias/E2E críticas. |
| RNF-07 | Integridad de datos | Transacciones/RPC atómicas para descuento de stock y confirmación de pedidos; auditoría con `created_at` / `updated_at`. |
| RNF-08 | Entornos | Separación clara entre local/desarrollo, pruebas (preview) y producción (Supabase y Culqi). |

---

## 3. Lista consolidada de confirmaciones pendientes con el cliente

1. País, moneda oficial y formato de precios (incluye impuestos o no).
2. Comprobantes requeridos (boleta/factura, DNI/RUC).
3. Zonas, tarifas de envío, envío gratis y recojo en tienda.
4. Checkout como invitado vs. registro obligatorio.
5. Métodos de pago habilitados en Culqi.
6. Logotipo oficial, paleta de colores, tipografías y referencias aprobadas.
7. Catálogo inicial (número de categorías, productos, variantes y fotografías).
8. Regla de reserva/descuento de stock y políticas de devolución/cancelación.
9. Roles administrativos y canales de notificación al cliente.
10. Dominio definitivo y mapa de URLs anteriores de Shopify (para redirecciones 301).
