-- Production hardening: query indexes and private service-only tables.
-- These indexes cover foreign keys reported by Supabase's database linter.
create index if not exists affiliate_products_created_by_idx
  on public.affiliate_products (created_by)
  where created_by is not null;

create index if not exists community_comments_author_idx
  on public.community_comments (author_id, created_at desc);
create index if not exists community_comments_reviewed_by_idx
  on public.community_comments (reviewed_by)
  where reviewed_by is not null;

create index if not exists community_moderation_log_moderator_idx
  on public.community_moderation_log (moderator_id, created_at desc);

create index if not exists community_posts_reviewed_by_idx
  on public.community_posts (reviewed_by)
  where reviewed_by is not null;

create index if not exists community_reports_post_idx
  on public.community_reports (post_id)
  where post_id is not null;
create index if not exists community_reports_comment_idx
  on public.community_reports (comment_id)
  where comment_id is not null;
create index if not exists community_reports_reviewed_by_idx
  on public.community_reports (reviewed_by)
  where reviewed_by is not null;

-- These tables are internal implementation details used only by trusted Edge Functions.
-- RLS is enabled and intentionally has no client policies; revoke table privileges as
-- defense in depth so anon/authenticated clients cannot query or mutate them directly.
revoke all on table public.fish_scan_rate_limits from anon, authenticated;
revoke all on table public.za_admin_login_attempts from anon, authenticated;
revoke all on table public.za_admin_sessions from anon, authenticated;
