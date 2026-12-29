-- Una transacción por producto, incluidas sus variantes y la categoría nueva.
-- Se conservan RLS y los permisos del usuario que invoca la función.
create or replace function public.save_catalog_product(
  p_product jsonb, p_variants jsonb, p_create_only boolean
) returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  prod public.products%rowtype;
  variant public.product_variants%rowtype;
  patch jsonb;
  seen uuid[] := '{}';
  category_id_value uuid;
  product_id_value uuid;
  variant_id_value uuid;
  sku_value text;
begin
  if public.is_admin() is not true then
    raise insufficient_privilege;
  end if;

  if p_create_only is null or jsonb_typeof(p_product) is distinct from 'object'
     or jsonb_typeof(p_variants) is distinct from 'array'
     or nullif(trim(p_product->>'name'), '') is null
     or nullif(trim(p_product->>'slug'), '') is null then
    raise exception 'invalid_product';
  end if;

  if p_create_only then
    if p_product ? 'id' or jsonb_array_length(p_variants) <> 1 then
      raise exception 'invalid_product';
    end if;
  elsif p_product->>'id' is not null then
    select * into prod from public.products
      where id = (p_product->>'id')::uuid for update;
    if not found or prod.slug <> p_product->>'slug' then
      raise exception 'product_mismatch';
    end if;
  else
    select * into prod from public.products
      where slug = p_product->>'slug' for update;
  end if;

  product_id_value := prod.id;
  if jsonb_array_length(p_variants) = 0 and
     (product_id_value is null or p_product->>'id' is null) then
    raise exception 'missing_variant';
  end if;

  -- Un CSV antiguo identifica la colección por nombre en vez de por UUID.
  if p_product->>'category_id' is null and p_product->>'category_name' is not null then
    select id into category_id_value from public.categories
      where slug = p_product->>'category_slug';
    if not found then
      begin
        select id into strict category_id_value from public.categories
          where lower(name) = lower(p_product->>'category_name');
      exception
        when no_data_found then
          insert into public.categories (name, slug)
            values (p_product->>'category_name', p_product->>'category_slug')
            returning id into category_id_value;
        when too_many_rows then raise exception 'ambiguous_category';
      end;
    end if;
  end if;

  prod := jsonb_populate_record(prod, p_product);
  if category_id_value is not null then
    prod.category_id := category_id_value;
  end if;
  if product_id_value is null then
    insert into public.products (
      name, slug, category_id, short_description, description, base_price_cents,
      compare_at_price_cents, status, is_featured
    ) values (
      prod.name, prod.slug, prod.category_id, prod.short_description, prod.description,
      coalesce(prod.base_price_cents, (p_variants->0->>'price_cents')::integer),
      prod.compare_at_price_cents, coalesce(prod.status, 'active'), coalesce(prod.is_featured, false)
    ) returning id into product_id_value;
  else
    update public.products set
      name = prod.name, category_id = prod.category_id, short_description = prod.short_description,
      description = prod.description, base_price_cents = prod.base_price_cents,
      compare_at_price_cents = prod.compare_at_price_cents,
      status = prod.status, is_featured = prod.is_featured
    where id = product_id_value;
  end if;

  for patch in select value from jsonb_array_elements(p_variants) loop
    if jsonb_typeof(patch) <> 'object' or
       (nullif(trim(patch->>'name'), '') is null and
        patch->>'id' is null and nullif(trim(patch->>'sku'), '') is null) then
      raise exception 'missing_variant';
    end if;
    variant := null;
    sku_value := nullif(trim(patch->>'sku'), '');
    if patch->>'id' is not null then
      select * into variant from public.product_variants
        where id = (patch->>'id')::uuid and product_id = product_id_value for update;
      if not found then
        raise exception 'variant_mismatch';
      end if;
    elsif sku_value is not null then
      select * into variant from public.product_variants where sku = sku_value for update;
      if found and variant.product_id <> product_id_value then
        raise exception 'sku_conflict';
      end if;
    end if;

    -- Sin identificador solo es seguro reutilizar un nombre inequívoco.
    if variant.id is null and not p_create_only and patch->>'name' is not null then
      begin
        select * into strict variant from public.product_variants
          where product_id = product_id_value and name = patch->>'name' for update;
      exception
        when no_data_found then variant := null;
        when too_many_rows then raise exception 'ambiguous_variant';
      end;
      if variant.sku is not null and sku_value is not null and variant.sku <> sku_value then
        raise exception 'sku_conflict';
      end if;
    end if;

    variant_id_value := variant.id;
    -- Los CSV antiguos contienen el precio efectivo. Si ya se hereda,
    -- conservar esa relación con el precio base.
    if not (p_product ? 'base_price_cents') and variant.price_cents is null
       and (patch->>'price_cents')::integer = prod.base_price_cents then
      patch := patch - 'price_cents';
    end if;
    variant := jsonb_populate_record(variant, patch);
    if variant_id_value is null then
      insert into public.product_variants (
        product_id, name, sku, shade_hex, presentation, price_cents, stock_quantity, is_active, sort_order
      ) values (
        product_id_value, coalesce(variant.name, 'Estándar'), variant.sku, variant.shade_hex, variant.presentation,
        variant.price_cents, coalesce(variant.stock_quantity, 0), coalesce(variant.is_active, true),
        coalesce(variant.sort_order, 0)
      ) returning id into variant_id_value;
    else
      if variant_id_value = any(seen) then
        raise exception 'ambiguous_variant';
      end if;
      update public.product_variants set
        name = variant.name, sku = variant.sku, shade_hex = variant.shade_hex,
        presentation = variant.presentation, price_cents = variant.price_cents,
        stock_quantity = variant.stock_quantity, is_active = variant.is_active,
        sort_order = variant.sort_order
      where id = variant_id_value and product_id = product_id_value;
    end if;
    seen := array_append(seen, variant_id_value);
  end loop;
  return product_id_value;
end;
$$;

revoke execute on function public.save_catalog_product(jsonb, jsonb, boolean) from public, anon;
grant execute on function public.save_catalog_product(jsonb, jsonb, boolean) to authenticated;
