create extension if not exists pgcrypto;

create table if not exists public.affiliate_products (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' and char_length(slug) <= 140),
  description text not null default '' check (char_length(description) <= 2000),
  category text not null check (char_length(btrim(category)) between 2 and 60),
  brand text not null default '' check (char_length(brand) <= 80),
  merchant_name text not null check (char_length(btrim(merchant_name)) between 2 and 80),
  price_php numeric(12,2) check (price_php is null or price_php >= 0),
  price_note text not null default '' check (char_length(price_note) <= 80),
  affiliate_url text not null default '' check (affiliate_url = '' or affiliate_url ~* '^https://[^[:space:]]+$'),
  image_path text not null default '' check (char_length(image_path) <= 240),
  image_alt text not null default '' check (char_length(image_alt) <= 180),
  status text not null default 'draft' check (status in ('draft','published','archived')),
  is_featured boolean not null default false,
  sort_order integer not null default 0 check (sort_order between -100000 and 100000),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint published_products_need_https_link check (status <> 'published' or affiliate_url ~* '^https://[^[:space:]]+$')
);
create index if not exists affiliate_products_public_sort_idx on public.affiliate_products(status, is_featured desc, sort_order, updated_at desc);
alter table public.affiliate_products enable row level security;
drop policy if exists "Public reads published affiliate products" on public.affiliate_products;
create policy "Public reads published affiliate products" on public.affiliate_products for select to anon, authenticated using (status = 'published' or coalesce(((select auth.jwt())->'app_metadata'->>'role') = 'admin', false));
drop policy if exists "Admins create affiliate products" on public.affiliate_products;
create policy "Admins create affiliate products" on public.affiliate_products for insert to authenticated with check (coalesce(((select auth.jwt())->'app_metadata'->>'role') = 'admin', false) and (created_by is null or created_by = (select auth.uid())));
drop policy if exists "Admins update affiliate products" on public.affiliate_products;
create policy "Admins update affiliate products" on public.affiliate_products for update to authenticated using (coalesce(((select auth.jwt())->'app_metadata'->>'role') = 'admin', false)) with check (coalesce(((select auth.jwt())->'app_metadata'->>'role') = 'admin', false));
drop policy if exists "Admins delete affiliate products" on public.affiliate_products;
create policy "Admins delete affiliate products" on public.affiliate_products for delete to authenticated using (coalesce(((select auth.jwt())->'app_metadata'->>'role') = 'admin', false));
grant select on public.affiliate_products to anon, authenticated;
grant insert, update, delete on public.affiliate_products to authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values ('shop-products','shop-products',true,5242880,array['image/jpeg','image/png','image/webp']) on conflict (id) do update set public=true, file_size_limit=5242880, allowed_mime_types=array['image/jpeg','image/png','image/webp'];
drop policy if exists "Admins read shop product objects" on storage.objects;
create policy "Admins read shop product objects" on storage.objects for select to authenticated using (bucket_id = 'shop-products' and coalesce(((select auth.jwt())->'app_metadata'->>'role') = 'admin', false));
drop policy if exists "Admins upload shop product objects" on storage.objects;
create policy "Admins upload shop product objects" on storage.objects for insert to authenticated with check (bucket_id = 'shop-products' and coalesce(((select auth.jwt())->'app_metadata'->>'role') = 'admin', false));
drop policy if exists "Admins update shop product objects" on storage.objects;
create policy "Admins update shop product objects" on storage.objects for update to authenticated using (bucket_id = 'shop-products' and coalesce(((select auth.jwt())->'app_metadata'->>'role') = 'admin', false)) with check (bucket_id = 'shop-products' and coalesce(((select auth.jwt())->'app_metadata'->>'role') = 'admin', false));
drop policy if exists "Admins delete shop product objects" on storage.objects;
create policy "Admins delete shop product objects" on storage.objects for delete to authenticated using (bucket_id = 'shop-products' and coalesce(((select auth.jwt())->'app_metadata'->>'role') = 'admin', false));
