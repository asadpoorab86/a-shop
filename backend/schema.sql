-- A-Shop database schema for Arianet BaaS (Supabase-compatible Postgres).
-- MANUAL FALLBACK copy: preferred setup is Arianet Git deploy, which runs
-- arianet/migrations/0001_schema.sql automatically on push. Only if you are
-- not using Git deploy, run this FIRST in the Arianet SQL Editor, then run
-- backend/seed.sql.
-- Idempotent: safe to re-run. Never expose the service/secret key in the browser;
-- the public anon key is safe only because Row Level Security is enabled below.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- tables
create table if not exists public.categories (
  id text primary key, name text not null, visual text not null default 'accessory',
  hue int not null default 356, created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.brands (
  id text primary key, name text not null unique,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.products (
  id text primary key, sku text unique, name text not null,
  brand_id text references public.brands(id) on delete set null,
  category_id text references public.categories(id) on delete set null,
  price bigint not null check (price >= 0), old_price bigint check (old_price is null or old_price >= 0),
  discount int not null default 0 check (discount between 0 and 95),
  rating numeric(2,1) not null default 0 check (rating between 0 and 5),
  reviews_count int not null default 0 check (reviews_count >= 0),
  stock int not null default 0 check (stock >= 0), sold int not null default 0 check (sold >= 0),
  warranty text, seller text,
  colors jsonb not null default '[]'::jsonb, variants jsonb not null default '[]'::jsonb,
  features jsonb not null default '[]'::jsonb, specs jsonb not null default '{}'::jsonb,
  description text, tags jsonb not null default '[]'::jsonb,
  is_amazing boolean not null default false, hue int not null default 356,
  visual text not null default 'accessory', is_active boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text, phone text, email text,
  role text not null default 'customer' check (role in ('customer','admin')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text, recipient text not null, phone text not null, province text, city text not null,
  address text not null, postal_code text, is_default boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id text not null references public.products(id) on delete cascade,
  variant text not null default '', qty int not null check (qty between 1 and 10),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (user_id, product_id, variant)
);
create table if not exists public.favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id text not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(), primary key (user_id, product_id)
);
create table if not exists public.coupons (
  code text primary key, title text, percent int not null check (percent between 1 and 90),
  max_discount bigint not null default 0, min_total bigint not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tracking_code text not null unique,
  status text not null default 'registered'
    check (status in ('registered','confirmed','preparing','shipped','delivered','cancelled')),
  payment_method text not null check (payment_method in ('on_delivery','store_contact')),
  subtotal bigint not null, discount bigint not null default 0,
  shipping bigint not null default 0, total bigint not null,
  coupon_code text, address jsonb not null default '{}'::jsonb,
  delivery_slot text, note text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id text references public.products(id) on delete set null,
  product_name text not null, variant text not null default '',
  unit_price bigint not null, qty int not null check (qty > 0),
  created_at timestamptz not null default now()
);
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id text not null references public.products(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  display_name text not null, rating int not null check (rating between 1 and 5),
  title text, body text, verified boolean not null default false,
  helpful int not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  product_id text not null references public.products(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  display_name text not null, question text not null, answer text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.banners (
  id bigint primary key, title text not null, subtitle text, link text,
  sort_order int not null default 0, is_active boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create index if not exists idx_products_category on public.products(category_id) where is_active;
create index if not exists idx_products_brand on public.products(brand_id) where is_active;
create index if not exists idx_products_price on public.products(price) where is_active;
create index if not exists idx_products_amazing on public.products(is_amazing) where is_active;
create index if not exists idx_cart_user on public.cart_items(user_id);
create index if not exists idx_orders_user on public.orders(user_id, created_at desc);
create index if not exists idx_order_items_order on public.order_items(order_id);
create index if not exists idx_reviews_product on public.reviews(product_id, created_at desc);
create index if not exists idx_addresses_user on public.addresses(user_id);

-- ---------------------------------------------------------------- helpers
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin') $$;

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

do $$
declare t text;
begin
  foreach t in array array['categories','brands','products','profiles','addresses','cart_items','coupons','orders','reviews','questions','banners']
  loop
    execute format('drop trigger if exists trg_touch_%I on public.%I', t, t);
    execute format('create trigger trg_touch_%I before update on public.%I for each row execute function public.touch_updated_at()', t, t);
  end loop;
end $$;

-- Create a profile automatically for every new Auth user.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles(id, display_name, email, phone)
  values (new.id,
          coalesce(new.raw_user_meta_data->>'display_name', split_part(coalesce(new.email,''),'@',1)),
          new.email, new.phone)
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Users must not promote themselves to admin through a profile update.
create or replace function public.prevent_role_escalation()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if new.role is distinct from old.role and not public.is_admin()
     and coalesce(auth.role(),'') <> 'service_role' then
    raise exception 'role_change_forbidden';
  end if;
  return new;
end $$;
drop trigger if exists trg_prevent_role_escalation on public.profiles;
create trigger trg_prevent_role_escalation before update on public.profiles
  for each row execute function public.prevent_role_escalation();

-- ---------------------------------------------------------------- RLS
alter table public.categories enable row level security;
alter table public.brands enable row level security;
alter table public.products enable row level security;
alter table public.profiles enable row level security;
alter table public.addresses enable row level security;
alter table public.cart_items enable row level security;
alter table public.favorites enable row level security;
alter table public.coupons enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.reviews enable row level security;
alter table public.questions enable row level security;
alter table public.banners enable row level security;

-- Public catalog reads; admin writes.
do $$
declare t text;
begin
  foreach t in array array['categories','brands','banners']
  loop
    execute format('drop policy if exists %I on public.%I', t||'_public_read', t);
    execute format('create policy %I on public.%I for select to anon, authenticated using (true)', t||'_public_read', t);
    execute format('drop policy if exists %I on public.%I', t||'_admin_write', t);
    execute format('create policy %I on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t||'_admin_write', t);
  end loop;
end $$;

drop policy if exists products_public_read on public.products;
create policy products_public_read on public.products for select to anon, authenticated
  using (is_active or public.is_admin());
drop policy if exists products_admin_write on public.products;
create policy products_admin_write on public.products for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists coupons_public_read on public.coupons;
create policy coupons_public_read on public.coupons for select to anon, authenticated using (is_active or public.is_admin());
drop policy if exists coupons_admin_write on public.coupons;
create policy coupons_admin_write on public.coupons for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists reviews_public_read on public.reviews;
create policy reviews_public_read on public.reviews for select to anon, authenticated using (true);
drop policy if exists reviews_insert_own on public.reviews;
create policy reviews_insert_own on public.reviews for insert to authenticated
  with check (user_id = auth.uid());
drop policy if exists reviews_update_own on public.reviews;
create policy reviews_update_own on public.reviews for update to authenticated
  using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid() or public.is_admin());
drop policy if exists reviews_delete_own on public.reviews;
create policy reviews_delete_own on public.reviews for delete to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists questions_public_read on public.questions;
create policy questions_public_read on public.questions for select to anon, authenticated using (true);
drop policy if exists questions_insert_own on public.questions;
create policy questions_insert_own on public.questions for insert to authenticated
  with check (user_id = auth.uid());
drop policy if exists questions_admin_answer on public.questions;
create policy questions_admin_answer on public.questions for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Own-row tables.
drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own on public.profiles for insert to authenticated
  with check (id = auth.uid() and role = 'customer');
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());

do $$
declare t text;
begin
  foreach t in array array['addresses','cart_items','favorites']
  loop
    execute format('drop policy if exists %I on public.%I', t||'_own', t);
    execute format('create policy %I on public.%I for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())', t||'_own', t);
  end loop;
end $$;

-- Orders are created only through place_order(); direct inserts are not granted.
drop policy if exists orders_read on public.orders;
create policy orders_read on public.orders for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
drop policy if exists orders_admin_update on public.orders;
create policy orders_admin_update on public.orders for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists order_items_read on public.order_items;
create policy order_items_read on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id
                 and (o.user_id = auth.uid() or public.is_admin())));

-- ---------------------------------------------------------------- place_order RPC
create or replace function public.place_order(
  p_items jsonb, p_address jsonb, p_payment_method text,
  p_delivery_slot text default null, p_coupon_code text default null, p_note text default null
) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_item jsonb; v_product public.products%rowtype;
  v_subtotal bigint := 0; v_discount bigint := 0; v_shipping bigint := 0; v_total bigint := 0;
  v_coupon public.coupons%rowtype; v_order_id uuid; v_tracking text;
begin
  if v_user is null then raise exception 'login_required'; end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'empty_cart';
  end if;
  if p_payment_method not in ('on_delivery','store_contact') then
    raise exception 'invalid_payment_method';
  end if;
  if coalesce(p_address->>'recipient','') = '' or coalesce(p_address->>'phone','') = ''
     or coalesce(p_address->>'city','') = '' or coalesce(p_address->>'address','') = '' then
    raise exception 'invalid_address';
  end if;

  -- Lock products in a stable order, validate stock and price from the DB (never trust the client).
  for v_item in select value from jsonb_array_elements(p_items) order by value->>'product_id'
  loop
    if coalesce((v_item->>'qty')::int,0) < 1 or (v_item->>'qty')::int > 10 then
      raise exception 'invalid_qty';
    end if;
    select * into v_product from public.products
      where id = v_item->>'product_id' and is_active for update;
    if not found then raise exception 'product_not_found:%', v_item->>'product_id'; end if;
    if v_product.stock < (v_item->>'qty')::int then
      raise exception 'out_of_stock:%', v_product.name;
    end if;
    v_subtotal := v_subtotal + v_product.price * (v_item->>'qty')::int;
  end loop;

  if nullif(trim(coalesce(p_coupon_code,'')),'') is not null then
    select * into v_coupon from public.coupons
      where upper(code) = upper(trim(p_coupon_code)) and is_active;
    if found and v_subtotal >= v_coupon.min_total then
      v_discount := least(v_subtotal * v_coupon.percent / 100,
                          nullif(v_coupon.max_discount,0), v_subtotal);
      v_discount := coalesce(v_discount, v_subtotal * v_coupon.percent / 100);
    end if;
  end if;

  v_shipping := case when v_subtotal - v_discount >= 2000000 then 0 else 79000 end;
  v_total := v_subtotal - v_discount + v_shipping;
  v_tracking := 'AS-' || to_char(now(),'YYMMDD') || '-' ||
                upper(substr(replace(gen_random_uuid()::text,'-',''),1,6));

  insert into public.orders(user_id,tracking_code,status,payment_method,subtotal,discount,
                            shipping,total,coupon_code,address,delivery_slot,note)
  values (v_user,v_tracking,'registered',p_payment_method,v_subtotal,v_discount,
          v_shipping,v_total,nullif(upper(trim(coalesce(p_coupon_code,''))),''),p_address,
          p_delivery_slot,p_note)
  returning id into v_order_id;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    select * into v_product from public.products where id = v_item->>'product_id' for update;
    if v_product.stock < (v_item->>'qty')::int then
      raise exception 'out_of_stock:%', v_product.name;
    end if;
    update public.products
      set stock = stock - (v_item->>'qty')::int, sold = sold + (v_item->>'qty')::int
      where id = v_product.id;
    insert into public.order_items(order_id,product_id,product_name,variant,unit_price,qty)
    values (v_order_id,v_product.id,v_product.name,coalesce(v_item->>'variant',''),
            v_product.price,(v_item->>'qty')::int);
  end loop;

  delete from public.cart_items where user_id = v_user;
  return jsonb_build_object('order_id',v_order_id,'tracking_code',v_tracking,
    'subtotal',v_subtotal,'discount',v_discount,'shipping',v_shipping,'total',v_total,
    'status','registered');
end $$;

revoke all on function public.place_order(jsonb,jsonb,text,text,text,text) from public, anon;
grant execute on function public.place_order(jsonb,jsonb,text,text,text,text) to authenticated;
grant execute on function public.is_admin() to anon, authenticated;

-- Make an existing Auth user admin (run manually after creating the admin user):
-- update public.profiles set role='admin' where email='admin@a-shop.ir';

-- ---------------------------------------------------------------- grants
-- RLS policies decide which rows are visible; table grants decide whether the
-- anon/authenticated API roles may touch the table at all. Arianet does not
-- grant these automatically, so they must be explicit.
grant usage on schema public to anon, authenticated;
grant select on public.categories, public.brands, public.products,
  public.coupons, public.reviews, public.questions, public.banners
  to anon, authenticated;
grant select, insert, update, delete on public.categories, public.brands,
  public.products, public.coupons, public.banners, public.profiles,
  public.addresses, public.cart_items, public.favorites, public.reviews,
  public.questions to authenticated;
grant select, update on public.orders to authenticated;
grant select on public.order_items to authenticated;
