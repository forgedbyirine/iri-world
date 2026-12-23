-- Run after the diary owner function is installed.
create table public.locker_decorations (
  slot text primary key check (slot = 'published'),
  content jsonb not null check (jsonb_typeof(content) = 'array')
);
alter table public.locker_decorations enable row level security;
revoke all on public.locker_decorations from public, anon, authenticated;
grant select on public.locker_decorations to anon, authenticated;
grant insert, update on public.locker_decorations to authenticated;
create policy locker_read on public.locker_decorations for select to anon, authenticated using (true);
create policy locker_write on public.locker_decorations for all to authenticated
  using ((select public.is_diary_owner())) with check ((select public.is_diary_owner()));
