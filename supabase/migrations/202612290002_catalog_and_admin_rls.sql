-- ============================================================================
-- TRENDY — Migración 0002: Catálogo (categorías, productos, variantes/stock)
-- y políticas RLS para administración segura.
-- ============================================================================

-- 1. Categorías
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_categories_active_sort
  on public.categories(is_active, sort_order);

drop trigger if exists trg_categories_updated_at on public.categories;
create trigger trg_categories_updated_at
  before update on public.categories
  for each row
  execute function public.set_updated_at();

-- 2. Productos
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  slug text not null unique,
  short_description text,
  description text,
  base_price_cents integer not null check (base_price_cents >= 0),
  compare_at_price_cents integer check (compare_at_price_cents is null or compare_at_price_cents >= 0),
  status text not null default 'draft' check (status in ('draft', 'active', 'archived')),
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_products_category on public.products(category_id);
create index if not exists idx_products_status_featured on public.products(status, is_featured);

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
  before update on public.products
  for each row
  execute function public.set_updated_at();

-- 3. Variantes / tonos / inventario por variante
create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  sku text unique,
  name text not null default 'Estándar',
  shade_hex text check (shade_hex is null or shade_hex ~ '^#[0-9A-Fa-f]{6}$'),
  presentation text,
  price_cents integer check (price_cents is null or price_cents >= 0),
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_variants_product_active_sort
  on public.product_variants(product_id, is_active, sort_order);

drop trigger if exists trg_product_variants_updated_at on public.product_variants;
create trigger trg_product_variants_updated_at
  before update on public.product_variants
  for each row
  execute function public.set_updated_at();

-- 4. Habilitar RLS en todas las tablas del catálogo
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;

-- 5. Políticas RLS para categories
drop policy if exists "categories_select_public" on public.categories;
create policy "categories_select_public"
  on public.categories
  for select
  to anon, authenticated
  using (is_active = true);

drop policy if exists "categories_select_admin" on public.categories;
create policy "categories_select_admin"
  on public.categories
  for select
  to authenticated
  using (public.is_admin());

drop policy if exists "categories_insert_admin" on public.categories;
create policy "categories_insert_admin"
  on public.categories
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "categories_update_admin" on public.categories;
create policy "categories_update_admin"
  on public.categories
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "categories_delete_admin" on public.categories;
create policy "categories_delete_admin"
  on public.categories
  for delete
  to authenticated
  using (public.is_admin());

-- 6. Políticas RLS para products
drop policy if exists "products_select_public" on public.products;
create policy "products_select_public"
  on public.products
  for select
  to anon, authenticated
  using (status = 'active');

drop policy if exists "products_select_admin" on public.products;
create policy "products_select_admin"
  on public.products
  for select
  to authenticated
  using (public.is_admin());

drop policy if exists "products_insert_admin" on public.products;
create policy "products_insert_admin"
  on public.products
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "products_update_admin" on public.products;
create policy "products_update_admin"
  on public.products
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "products_delete_admin" on public.products;
create policy "products_delete_admin"
  on public.products
  for delete
  to authenticated
  using (public.is_admin());

-- 7. Políticas RLS para product_variants
drop policy if exists "variants_select_public" on public.product_variants;
create policy "variants_select_public"
  on public.product_variants
  for select
  to anon, authenticated
  using (
    is_active = true
    and exists (
      select 1
      from public.products p
      where p.id = product_id
        and p.status = 'active'
    )
  );

drop policy if exists "variants_select_admin" on public.product_variants;
create policy "variants_select_admin"
  on public.product_variants
  for select
  to authenticated
  using (public.is_admin());

drop policy if exists "variants_insert_admin" on public.product_variants;
create policy "variants_insert_admin"
  on public.product_variants
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "variants_update_admin" on public.product_variants;
create policy "variants_update_admin"
  on public.product_variants
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "variants_delete_admin" on public.product_variants;
create policy "variants_delete_admin"
  on public.product_variants
  for delete
  to authenticated
  using (public.is_admin());

-- 8. Categorías iniciales alineadas con la tienda
insert into public.categories (name, slug, description, sort_order, is_active)
values
  ('Labios', 'labios', 'Glosses, tintas y labiales', 1, true),
  ('Rostro', 'rostro', 'Bases, correctores y rubores', 2, true),
  ('Ojos', 'ojos', 'Máscaras, rizador y definición', 3, true),
  ('Sets', 'sets', 'Combos curados y regalos', 4, true),
  ('Accesorios', 'accesorios', 'Brochas, esponjas y herramientas', 5, true),
  ('Cuidado', 'cuidado', 'Sérums e hidratación diaria', 6, true)
on conflict (slug) do nothing;
