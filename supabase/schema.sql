-- Store schema (applied as migration 'store_schema')
create extension if not exists pgcrypto;

create table public.admins (user_id uuid primary key references auth.users(id) on delete cascade, created_at timestamptz default now());
alter table public.admins enable row level security;

create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

create policy admins_self_read on public.admins for select using (user_id = auth.uid());

create table public.settings (
  id int primary key default 1 check (id = 1),
  store_name_ar text not null default 'متجر الاشتراكات',
  store_name_en text not null default 'Subs Store',
  tagline_ar text default 'كل اشتراكاتك الرقمية. في مكان واحد.',
  tagline_en text default 'All your digital subscriptions. One place.',
  whatsapp text default '',
  currency text not null default 'AED',
  announcement_ar text default '',
  announcement_en text default '',
  show_sample_banner boolean not null default true,
  payments jsonb not null default '{"whatsapp": true, "stripe": false, "tap": false}',
  updated_at timestamptz default now()
);
insert into public.settings (id) values (1);

create table public.categories (
  id text primary key,
  name_ar text not null,
  name_en text not null,
  icon text not null default 'spark',
  color text not null default '#0071e3',
  sort int not null default 0,
  active boolean not null default true
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  category_id text references public.categories(id) on update cascade on delete set null,
  name_ar text not null,
  name_en text not null,
  tagline_ar text default '',
  tagline_en text default '',
  description_ar text default '',
  description_en text default '',
  delivery_ar text default '',
  delivery_en text default '',
  icon text not null default 'spark',
  color1 text not null default '#1d1d1f',
  color2 text not null default '#434344',
  image_url text,
  featured boolean not null default false,
  active boolean not null default true,
  is_sample boolean not null default false,
  sort int not null default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table public.plans (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  label_ar text not null,
  label_en text not null,
  months int,
  price numeric(10,2) not null check (price >= 0),
  compare_price numeric(10,2),
  stock int,
  active boolean not null default true,
  sort int not null default 0
);
create index on public.plans(product_id);
create index on public.products(category_id);

create sequence public.order_no_seq start 1001;
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_no int not null unique default nextval('public.order_no_seq'),
  customer_name text not null,
  phone text not null,
  email text,
  notes text,
  items jsonb not null,
  total numeric(10,2) not null,
  currency text not null default 'AED',
  payment_method text not null default 'whatsapp',
  payment_status text not null default 'unpaid',
  status text not null default 'pending' check (status in ('pending','confirmed','paid','delivered','cancelled','refunded')),
  admin_note text,
  lang text default 'ar',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.settings enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.plans enable row level security;
alter table public.orders enable row level security;

create policy settings_read on public.settings for select using (true);
create policy settings_admin on public.settings for update using (public.is_admin()) with check (public.is_admin());

create policy cat_read on public.categories for select using (active or public.is_admin());
create policy cat_admin on public.categories for all using (public.is_admin()) with check (public.is_admin());

create policy prod_read on public.products for select using (active or public.is_admin());
create policy prod_admin on public.products for all using (public.is_admin()) with check (public.is_admin());

create policy plan_read on public.plans for select using (active or public.is_admin());
create policy plan_admin on public.plans for all using (public.is_admin()) with check (public.is_admin());

create policy orders_admin on public.orders for all using (public.is_admin()) with check (public.is_admin());

-- Public order placement: prices are re-read from the DB, never trusted from the client
create or replace function public.place_order(p_items jsonb, p_name text, p_phone text, p_email text default null, p_notes text default null, p_lang text default 'ar')
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  it jsonb; pl record; qty int; line_items jsonb := '[]'::jsonb; tot numeric := 0; o record;
begin
  if coalesce(length(trim(p_name)),0) < 2 or length(p_name) > 80 then raise exception 'invalid_name'; end if;
  if p_phone !~ '^[+0-9 ]{7,20}$' then raise exception 'invalid_phone'; end if;
  if p_email is not null and length(p_email) > 120 then raise exception 'invalid_email'; end if;
  if p_notes is not null and length(p_notes) > 500 then raise exception 'notes_too_long'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 20 then raise exception 'invalid_items'; end if;
  for it in select * from jsonb_array_elements(p_items) loop
    qty := greatest(1, least(10, coalesce((it->>'qty')::int, 1)));
    select pl2.*, p.name_ar, p.name_en, p.slug, p.active as p_active into pl
      from plans pl2 join products p on p.id = pl2.product_id where pl2.id = (it->>'plan_id')::uuid;
    if not found or not pl.active or not pl.p_active then raise exception 'item_unavailable'; end if;
    if pl.stock is not null and pl.stock < qty then raise exception 'out_of_stock'; end if;
    line_items := line_items || jsonb_build_object('plan_id', pl.id, 'slug', pl.slug, 'name_ar', pl.name_ar, 'name_en', pl.name_en, 'plan_ar', pl.label_ar, 'plan_en', pl.label_en, 'price', pl.price, 'qty', qty);
    tot := tot + pl.price * qty;
  end loop;
  insert into orders (customer_name, phone, email, notes, items, total, lang)
    values (trim(p_name), trim(p_phone), nullif(trim(p_email),''), nullif(trim(p_notes),''), line_items, tot, coalesce(p_lang,'ar'))
    returning * into o;
  return jsonb_build_object('order_no', o.order_no, 'total', o.total, 'items', o.items, 'created_at', o.created_at);
end $$;
revoke all on function public.place_order(jsonb,text,text,text,text,text) from public;
grant execute on function public.place_order(jsonb,text,text,text,text,text) to anon, authenticated;

create or replace function public.touch_updated() returns trigger language plpgsql as $$ begin new.updated_at := now(); return new; end $$;
create trigger t_prod before update on public.products for each row execute function public.touch_updated();
create trigger t_ord before update on public.orders for each row execute function public.touch_updated();
create trigger t_set before update on public.settings for each row execute function public.touch_updated();

insert into storage.buckets (id, name, public) values ('product-images','product-images', true) on conflict do nothing;
create policy img_read on storage.objects for select using (bucket_id = 'product-images');
create policy img_admin_ins on storage.objects for insert with check (bucket_id = 'product-images' and public.is_admin());
create policy img_admin_upd on storage.objects for update using (bucket_id = 'product-images' and public.is_admin());
create policy img_admin_del on storage.objects for delete using (bucket_id = 'product-images' and public.is_admin());
;
alter function public.touch_updated() set search_path = public;
