# Project Brief — TRENDY

> **Estado del documento:** Borrador inicial (Fase 0). Los elementos marcados como `PENDIENTE DE CONFIRMACIÓN` requieren validación del negocio antes de implementarse.

---

## 1. Objetivo

Desarrollar **TRENDY**, una tienda virtual de maquillaje y productos de belleza completamente independiente de Shopify, con una experiencia visual moderna, elegante, rápida y escalable, acompañada de un panel administrativo para la operación diaria del negocio.

---

## 2. Problema que resuelve

- Reducir o eliminar la dependencia de la plataforma Shopify (suscripciones, limitaciones de personalización y acoplamiento visual/funcional).
- Contar con una identidad digital propia, optimizada para móvil y enfocada en conversión.
- Centralizar el control de productos, tonos/variantes, inventario y pedidos en una plataforma propia administrada por el negocio.

---

## 3. Público objetivo

- **General:** Clientes interesados en maquillaje y productos de belleza que compran desde dispositivos móviles o escritorio.
- **Segmentación detallada (edad, ubicación geográfica, hábitos, nivel de precio):** `PENDIENTE DE CONFIRMACIÓN`.
- **País / Moneda principal de venta (ej. Perú / PEN):** `PENDIENTE DE CONFIRMACIÓN` (el uso de Culqi sugiere operación en Perú, pero debe confirmarse oficialmente).

---

## 4. Alcance general

### Incluido en la visión inicial (MVP por fases)
1. Tienda pública responsive y mobile-first.
2. Exploración por categorías, búsqueda y filtros.
3. Fichas de producto con galería, descripción, precio, disponibilidad y selección de tonos/variantes.
4. Bolsa de compras con ajuste de cantidades y subtotal.
5. Checkout con datos de envío y cálculo de totales validado en servidor.
6. Integración de pagos mediante Culqi (iniciando en entorno de pruebas).
7. Consulta del estado de pedidos por parte del cliente.
8. Panel administrativo protegido para gestión de productos, categorías, inventario y pedidos.

### Fuera de alcance en esta primera intervención (Fase 0)
- Implementación de pantallas definitivas de tienda o panel admin.
- Creación/ejecución de migraciones en una base de datos real.
- Integración real de pagos con Culqi.
- Despliegue en producción.

---

## 5. Clasificación de funcionalidades

### Confirmadas (solicitud inicial)
- Tienda independiente de Shopify.
- Exploración de productos y categorías.
- Búsqueda y filtros de productos.
- Información, fotografías, precios y disponibilidad por producto.
- Selección de tonos y variantes de productos.
- Bolsa de compras (gestión de cantidades y subtotal).
- Formulario de datos de envío en checkout.
- Pagos con Culqi (entorno de pruebas primero).
- Consulta de estado de pedidos.
- Panel administrativo (productos, inventario, pedidos).
- Arquitectura con Next.js App Router, TypeScript strict, Tailwind CSS, shadcn/ui, Lucide React, Supabase, Vercel.

### Propuestas (recomendación arquitectónica, sujetas a aprobación)
- Registro de auditoría e idempotencia para webhooks de Culqi (`payment_events`).
- Validación de esquemas compartida cliente/servidor (ej. con `zod`).
- URLs amigables basadas en `slug` para productos y categorías (SEO).
- Redirecciones 301 desde URLs antiguas de Shopify al lanzar (si aplica y se entregan las URLs).
- Estados visuales de carga (skeletons), estados vacíos y manejo amigable de errores.

### Decisiones pendientes (`PENDIENTE DE CONFIRMACIÓN`)
- Identidad visual definitiva: logotipo oficial, paleta de colores exacta, tipografías aprobadas y tono editorial.
- Diseño final de vistas (el prototipo actual es únicamente referencia inicial, no diseño aprobado).
- Moneda oficial, impuestos incluidos o desglosados (ej. IGV) y comprobantes (boleta/factura).
- Modalidad de compra: invitado vs. cuenta obligatoria vs. ambas.
- Consulta de pedido: por código de pedido + correo/documento vs. historial en cuenta de usuario.
- Cobertura, operadores y tarifas de envío (fijo, por distrito/provincia, envío gratis desde cierto monto, recojo en tienda).
- Métodos de pago habilitados en Culqi (tarjetas, Yape, PagoEfectivo, cuotas, etc.).
- Política de reserva y descuento de stock (al crear la orden pendiente vs. al confirmar el pago).
- Política de cambios, devoluciones y cancelaciones.
- Cantidad inicial de productos, categorías y variantes a migrar/cargar.
- Roles exactos del panel administrativo (solo administrador vs. operadores/staff).
- Canal de notificaciones al cliente (correo transaccional, WhatsApp manual, etc.).
- Dominio final y lista de URLs previas de Shopify.

### Futuras etapas (post-MVP)
- Cupones, códigos de descuento y promociones automáticas.
- Lista de deseos (favoritos).
- Reseñas y valoraciones de clientes.
- Kits/combos y recomendaciones personalizadas.
- Integración con operadores logísticos y seguimiento automático en tiempo real.
- Emisión electrónica de comprobantes (boleta/factura).
- Analítica avanzada de conversión y marketing.
- Programa de fidelización o puntos.

---

## 6. Lineamientos de experiencia de usuario

- Moderna, femenina pero elegante, comercial y atractiva.
- Minimalista sin resultar vacía.
- Visualmente organizada, con jerarquía clara de textos y botones.
- Priorizar accesibilidad, legibilidad y facilidad de compra.
- Mobile-first y completamente responsive.
- Sin sombras exageradas, efectos innecesarios ni animaciones excesivas.
- El diseño previo de Shopify **no** condiciona la nueva interfaz.
- No se inventará el logotipo definitivo ni se reemplazarán recursos reales del negocio por piezas que simulen ser oficiales.
