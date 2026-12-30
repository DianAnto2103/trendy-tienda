-- ============================================================================
-- TRENDY — Migración 0004: Tabla product_images + bucket Supabase Storage
-- 'product-images' con políticas RLS y permisos explícitos.
-- ============================================================================

-- 1. Tabla de imágenes por producto (y opcionalmente por variante)
create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  variant_id uuid references public.product_variants(id) on delete set null,
  storage_path text not null unique,
  url text not null,
  alt_text text not null default '',
  is_primary boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_product_images_product_sort
  on public.product_images(product_id, is_primary desc, sort_order asc, created_at asc);

create index if not exists idx_product_images_variant
  on public.product_images(variant_id);

-- 2. Permisos de tabla
grant all on table public.product_images to service_role;
grant select, insert, update, delete on table public.product_images to authenticated;
grant select on table public.product_images to anon;

-- 3. Habilitar RLS en product_images
alter table public.product_images enable row level security;

drop policy if exists "product_images_select_public" on public.product_images;
create policy "product_images_select_public"
  on public.product_images
  for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.products p
      where p.id = product_id
        and p.status = 'active'
    )
  );

drop policy if exists "product_images_select_admin" on public.product_images;
create policy "product_images_select_admin"
  on public.product_images
  for select
  to authenticated
  using (public.is_admin());

drop policy if exists "product_images_insert_admin" on public.product_images;
create policy "product_images_insert_admin"
  on public.product_images
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "product_images_update_admin" on public.product_images;
create policy "product_images_update_admin"
  on public.product_images
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "product_images_delete_admin" on public.product_images;
create policy "product_images_delete_admin"
  on public.product_images
  for delete
  to authenticated
  using (public.is_admin());

-- 4. Bucket público 'product-images' en Supabase Storage
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- 5. Políticas RLS en storage.objects para el bucket 'product-images'
drop policy if exists "storage_product_images_select_public" on storage.objects;
create policy "storage_product_images_select_public"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'product-images');

drop policy if exists "storage_product_images_insert_admin" on storage.objects;
create policy "storage_product_images_insert_admin"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "storage_product_images_update_admin" on storage.objects;
create policy "storage_product_images_update_admin"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'product-images' and public.is_admin())
  with check (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "storage_product_images_delete_admin" on storage.objects;
create policy "storage_product_images_delete_admin"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'product-images' and public.is_admin());
