-- Ejecutar en una base de pruebas con una sesión de administración simulada.
begin;
set local role authenticated;

do $$
declare
  prod_id uuid;
  tone_id uuid;
  item jsonb := '{"slug":"test-trendy-rose","name":"Rose","base_price_cents":2000,
    "is_featured":true,"short_description":"Brillo","status":"active"}';
  tones jsonb := '[{"sku":"TEST-ROSE","name":"Nude","price_cents":2500,
    "shade_hex":"#AB1234","is_active":false,"stock_quantity":12}]';
begin
  prod_id := public.save_catalog_product(item, tones, true);
  select id into strict tone_id from public.product_variants where product_id = prod_id;

  -- La columna de precio del CSV antiguo es el precio de la variante.
  perform public.save_catalog_product(
    '{"name":"Rose","slug":"test-trendy-rose"}',
    '[{"sku":"TEST-ROSE","name":"Nude","price_cents":2500,"stock_quantity":3}]', false);
  if not exists (
    select 1 from public.products p join public.product_variants v on v.product_id = p.id
    where p.id = prod_id and v.id = tone_id and p.base_price_cents = 2000 and p.is_featured
      and p.short_description = 'Brillo' and not v.is_active and v.stock_quantity = 3
      and v.price_cents = 2500 and v.shade_hex = '#AB1234'
  ) then raise exception 'El CSV alteró otros atributos'; end if;

  begin
    perform public.save_catalog_product(item || '{"slug":"test-trendy-conflict"}', tones, true);
    raise exception 'Se aceptó un SKU ajeno';
  exception when raise_exception then
    if sqlerrm <> 'sku_conflict' then raise; end if;
  end;
  if exists (select 1 from public.products where slug = 'test-trendy-conflict') then
    raise exception 'Se publicó un producto incompleto';
  end if;

  begin
    perform public.save_catalog_product(
      item || jsonb_build_object('id', prod_id, 'base_price_cents', 999),
      '[{"name":"Otra","stock_quantity":1},{"name":"Fallo","stock_quantity":-1}]', false);
    raise exception 'Se aceptó stock negativo';
  exception when check_violation then null;
  end;
  if (select count(*) from public.product_variants where product_id = prod_id) <> 1
     or (select base_price_cents from public.products where id = prod_id) <> 2000 then
    raise exception 'Actualización parcial del producto';
  end if;

  perform public.save_catalog_product(
    item || jsonb_build_object('id', prod_id, 'category_name', 'Prueba', 'category_slug', 'test-prueba'),
    jsonb_build_array(jsonb_build_object('id', tone_id, 'name', 'Nude', 'stock_quantity', 5)), false);
  if not exists (select 1 from public.product_variants where id = tone_id and stock_quantity = 5
                  and sku = 'TEST-ROSE' and not is_active) then
    raise exception 'Falló la actualización parcial por ID';
  end if;
end;
$$;
rollback;
