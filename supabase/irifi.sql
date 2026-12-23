-- Run in the diary project after diary.sql. Only the IRIFI API accesses this table.
begin;
-- Sign-out removes the Auth session even while its access JWT has time left.
create or replace function public.irifi_owner_active() returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.is_diary_owner() and exists (
    select 1 from auth.sessions
    where id = (auth.jwt()->>'session_id')::uuid and user_id = auth.uid()
  )
$$;
revoke all on function public.irifi_owner_active() from public, anon;
grant execute on function public.irifi_owner_active() to authenticated;
create table if not exists public.irifi_shelf (
  id smallint primary key check (id=1),
  version integer not null default 0,
  lists jsonb not null check (jsonb_typeof(lists)='array')
);
alter table public.irifi_shelf enable row level security;
revoke all on public.irifi_shelf from public,anon,authenticated;
grant select, update on public.irifi_shelf to service_role;
insert into public.irifi_shelf(id,lists)
values(1,'[{"id":"7wQgOC5tOEXaKaqQcy898f","title":"Dark R&B"}]'::jsonb)
on conflict do nothing;
commit;
