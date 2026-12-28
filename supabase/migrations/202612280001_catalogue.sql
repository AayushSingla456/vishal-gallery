create table public.users (
 id uuid primary key references auth.users on delete cascade,
 display_name text not null, role text not null default 'admin' check(role='admin'),
 active boolean not null default false
);
alter table public.users enable row level security;
revoke all on public.users from public, anon, authenticated;
grant select on public.users to authenticated;
create policy own_profile on public.users for select to authenticated using (id=(select auth.uid()));

create function public.is_admin() returns boolean language sql stable security invoker
set search_path = '' as $$
 select exists(select from public.users where id=auth.uid() and active and role='admin')
$$;
revoke all on function public.is_admin() from public,anon;
grant execute on function public.is_admin() to authenticated;

create table public.categories (
 id uuid primary key default gen_random_uuid(), name text not null, slug text unique not null,
 position int not null default 0, visible boolean not null default false
);
insert into public.categories(name,slug,position,visible) values
 ('Sofas','sofas',1,true),('Beds','beds',2,true),('Dining Sets','dining-sets',3,true),
 ('Wardrobes','wardrobes',4,true),('Chairs','chairs',5,true);
create table public.products (
 id uuid primary key default gen_random_uuid(), category_id uuid not null references public.categories,
 slug text unique not null, name text not null, description text,
 dimensions_mm jsonb, price_paise bigint check(price_paise>=0),
 visible boolean not null default false, is_sample boolean not null default false,
 updated_at timestamptz not null default now()
);
create index products_category on public.products(category_id,visible);
create table public.product_variants (
 id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products on delete cascade,
 material text not null, colour text not null, swatch text, model_key text,
 unique(product_id,material,colour), unique(product_id,id)
);
create table public.product_media (
 id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products on delete cascade,
 variant_id uuid, kind text not null check(kind in ('photo','model')), storage_path text not null unique,
 alt_text text, position int not null default 0,
 foreign key(product_id,variant_id) references public.product_variants(product_id,id) on delete cascade
);
create index media_order on public.product_media(product_id,position);
create table public.collections (like public.categories including all);
create table public.collection_products (
 collection_id uuid references public.collections on delete cascade,
 product_id uuid references public.products on delete cascade, position int not null default 0,
 primary key(collection_id,product_id)
);
create index by_product on public.collection_products(product_id);
create table public.site_settings (
 singleton boolean primary key default true check(singleton),
 address text not null, phone text not null check(phone ~ '^[+]91[0-9]{10}$'),
 whatsapp text check(whatsapp ~ '^[+]91[0-9]{10}$'), hours text,
 banners jsonb not null default '[]', photos jsonb not null default '[]'
);
insert into public.site_settings(address,phone) values
 ('6, Aryasamaj Road, Nehru Ground, NIT, Faridabad, Haryana 121001','+917015786709');

do $$
declare t text;
begin
 foreach t in array array['categories','collections','products','product_variants','product_media','collection_products','site_settings'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from public, anon, authenticated',t);
  execute format('grant select on public.%I to anon, authenticated',t);
  execute format('grant insert,update,delete on public.%I to authenticated',t);
  execute format('create policy manage on public.%I for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))',t);
 end loop;
end $$;
create policy published on public.categories for select using (visible);
create policy published on public.collections for select using (visible);
create policy published on public.products for select using
 (visible and not is_sample and exists(select from public.categories where id=category_id));
create policy published on public.product_variants for select using (exists(select from public.products where id=product_id));
create policy published on public.product_media for select using (exists(select from public.products where id=product_id));
create policy published on public.collection_products for select using
 (exists(select from public.products where id=product_id) and exists(select from public.collections where id=collection_id));
create policy published on public.site_settings for select using (true);
