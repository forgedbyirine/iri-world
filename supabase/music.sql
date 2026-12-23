-- Create a separate Music owner in Supabase Auth first. Replace MUSIC_c1c7651a-0e38-4149-819e-ea8b06a51ef1 with its user ID.
begin;
create table public.music_collection (
  id smallint primary key check (id = 1),
  playlists jsonb not null check (jsonb_typeof(playlists) = 'array')
);
alter table public.music_collection enable row level security;
revoke all on public.music_collection from public, anon, authenticated;
grant select on public.music_collection to anon, authenticated;
grant insert, update on public.music_collection to authenticated;

create function public.is_music_owner() returns boolean
language sql stable security invoker set search_path = ''
as $$ select (select auth.uid()) = 'c1c7651a-0e38-4149-819e-ea8b06a51ef1'::uuid $$;
revoke all on function public.is_music_owner() from public, anon;
grant execute on function public.is_music_owner() to authenticated;

create policy music_read on public.music_collection for select to anon, authenticated using (true);
create policy music_insert on public.music_collection for insert to authenticated
  with check ((select public.is_music_owner()));
create policy music_update on public.music_collection for update to authenticated
  using ((select public.is_music_owner())) with check ((select public.is_music_owner()));
commit;
