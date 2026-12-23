-- Replace 078dba08-62a2-4de7-8098-7221053908b0 with the user ID from Authentication > Users before running.
begin;
create table public.diary_books (
  slot text primary key check (slot in ('draft', 'published')),
  content jsonb not null check (jsonb_typeof(content->'pages') = 'array')
);
alter table public.diary_books enable row level security;
revoke all on public.diary_books from public, anon, authenticated;
grant select on public.diary_books to anon, authenticated;
grant insert, update on public.diary_books to authenticated;

create function public.is_diary_owner() returns boolean
language sql stable security invoker set search_path = ''
as $$ select (select auth.uid()) = '078dba08-62a2-4de7-8098-7221053908b0'::uuid $$;
revoke all on function public.is_diary_owner() from public, anon;
grant execute on function public.is_diary_owner() to authenticated;

create policy published_only on public.diary_books for select
  to anon, authenticated using (slot = 'published');
create policy owner_access on public.diary_books for all to authenticated
  using ((select public.is_diary_owner()))
  with check ((select public.is_diary_owner()));
commit;
