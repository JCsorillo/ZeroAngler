-- Durable, privacy-minimizing quota for public Fish Scan requests.
create table if not exists public.fish_scan_rate_limits (
  id bigint generated always as identity primary key,
  ip_hash text not null check (ip_hash ~ '^[a-f0-9]{64}$'),
  scanned_at timestamptz not null default now()
);

create index if not exists fish_scan_rate_limits_ip_time_idx
  on public.fish_scan_rate_limits (ip_hash, scanned_at desc);

alter table public.fish_scan_rate_limits enable row level security;
revoke all on table public.fish_scan_rate_limits from public, anon, authenticated;
grant select, insert, delete on table public.fish_scan_rate_limits to service_role;
grant usage, select on sequence public.fish_scan_rate_limits_id_seq to service_role;

create or replace function public.consume_fish_scan_quota(p_ip_hash text, p_limit integer default 8)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  recent_count integer;
begin
  if p_ip_hash is null or p_ip_hash !~ '^[a-f0-9]{64}$' or p_limit < 1 or p_limit > 20 then
    return false;
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(p_ip_hash)::bigint);
  delete from public.fish_scan_rate_limits
   where scanned_at < pg_catalog.now() - interval '24 hours';

  select count(*) into recent_count
    from public.fish_scan_rate_limits
   where ip_hash = p_ip_hash
     and scanned_at > pg_catalog.now() - interval '1 hour';

  if recent_count >= p_limit then
    return false;
  end if;

  insert into public.fish_scan_rate_limits (ip_hash) values (p_ip_hash);
  return true;
end;
$$;

revoke all on function public.consume_fish_scan_quota(text, integer) from public, anon, authenticated;
grant execute on function public.consume_fish_scan_quota(text, integer) to service_role;
