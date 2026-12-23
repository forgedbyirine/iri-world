-- Run once after diary.sql in the same Supabase project.
begin;
create table public.creative_works (
  slot text primary key check (slot in ('draft','published')),
  content jsonb not null check (jsonb_typeof(content) = 'array')
);
alter table public.creative_works enable row level security;
revoke all on public.creative_works from public, anon, authenticated;
grant select on public.creative_works to anon, authenticated;
grant insert, update on public.creative_works to authenticated;
create policy works_visible on public.creative_works for select
  to anon, authenticated using (slot = 'published');
create policy works_owner on public.creative_works for all to authenticated
  using ((select public.is_diary_owner()))
  with check ((select public.is_diary_owner()));
commit;

