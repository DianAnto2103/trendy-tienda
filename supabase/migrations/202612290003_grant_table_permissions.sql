-- ============================================================================
-- TRENDY — Migración 0003: Permisos de tabla explícitos (GRANT) para roles
-- de Supabase. La seguridad por fila sigue controlada por RLS.
-- ============================================================================

grant usage on schema public to anon, authenticated, service_role;

grant all on table
  public.profiles,
  public.orders,
  public.order_items,
  public.categories,
  public.products,
  public.product_variants
to service_role;

grant select, insert, update, delete on table
  public.profiles,
  public.orders,
  public.order_items,
  public.categories,
  public.products,
  public.product_variants
to authenticated;

grant select on table
  public.categories,
  public.products,
  public.product_variants
to anon;
