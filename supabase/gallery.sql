-- Run once after diary.sql in the same Supabase project.
begin;
create table public.gallery_boards (
  slot text primary key check (slot in ('draft','published')),
  content jsonb not null check (jsonb_typeof(content) = 'array')
);
alter table public.gallery_boards enable row level security;
revoke all on public.gallery_boards from public, anon, authenticated;
grant select on public.gallery_boards to anon, authenticated;
grant insert, update on public.gallery_boards to authenticated;
create policy gallery_visible on public.gallery_boards for select
  to anon, authenticated using (slot = 'published');
create policy gallery_owner on public.gallery_boards for all to authenticated
  using ((select public.is_diary_owner()))
  with check ((select public.is_diary_owner()));
commit;
