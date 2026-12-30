-- ============================================================================
-- TRENDY — Migración 0006: Características de maquillaje por producto
-- (acabado, cobertura, tipo de piel, beneficios, ingredientes, modo de uso...).
-- Se guardan en una columna JSONB; las políticas RLS de products ya aplican.
-- ============================================================================

alter table public.products
  add column if not exists attributes jsonb not null default '{}'::jsonb;

alter table public.products
  drop constraint if exists products_attributes_is_object;

alter table public.products
  add constraint products_attributes_is_object
  check (jsonb_typeof(attributes) = 'object');
