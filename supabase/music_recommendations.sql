-- Run after music.sql. Visitors can only access the board through the RPC.
begin;
create table if not exists public.music_requests(
  id bigint generated always as identity primary key,
  visitor text not null, created timestamptz not null default now(),
  title text not null, artist text not null, nickname text not null, link text not null
);
create unique index if not exists music_unique_song on public.music_requests(lower(title),lower(artist));
create index if not exists music_recent on public.music_requests(created);
create table if not exists public.music_hearts(
  request bigint references public.music_requests(id) on delete cascade,
  visitor text not null, primary key(request,visitor)
);
alter table public.music_requests enable row level security;
alter table public.music_hearts enable row level security;
revoke all on public.music_requests,public.music_hearts from public,anon,authenticated;

create or replace function public.music_board(p_action text,p_visitor text,p_id bigint default null,
  p_title text default '',p_artist text default '',p_nickname text default '',p_link text default '')
returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if p_visitor is null or p_visitor !~ '^[a-f0-9]{32}$' then raise exception 'Invalid visitor.'; end if;
  if p_action='add' then
    if length(trim(p_title)) not between 1 and 100 or length(trim(p_artist)) not between 1 and 100
      or length(p_nickname)>32 or (p_link<>'' and p_link !~ '^https://open[.]spotify[.]com/track/[a-zA-Z0-9]{22}$')
    then raise exception 'Check title, artist and Spotify link.'; end if;
    perform pg_advisory_xact_lock(792461);
    if exists(select 1 from public.music_requests where visitor=p_visitor and created>now()-interval '15 seconds')
      or (select count(*) from public.music_requests where created>now()-interval '1 minute')>=30
    then raise exception 'Please wait before sending another song.'; end if;
    insert into public.music_requests(visitor,title,artist,nickname,link)
      values(p_visitor,trim(p_title),trim(p_artist),trim(p_nickname),p_link) on conflict do nothing;
    if not found then raise exception 'Already recommended. Give it a heart instead!'; end if;
  elsif p_action='like' then
    insert into public.music_hearts values(p_id,p_visitor) on conflict do nothing;
  elsif p_action='unlike' then
    delete from public.music_hearts where request=p_id and visitor=p_visitor;
  elsif p_action='delete' then
    if public.is_music_owner() is not true then raise exception 'Owner sign-in required.'; end if;
    delete from public.music_requests where id=p_id;
  elsif p_action is distinct from 'list' then raise exception 'Invalid action.';
  end if;
  return (select coalesce(jsonb_agg(t order by t.id desc),'[]'::jsonb) from (
    select r.id,r.title,r.artist,r.nickname,r.link,count(h.request) likes,
      coalesce(bool_or(h.visitor=p_visitor),false) liked
    from public.music_requests r left join public.music_hearts h on h.request=r.id group by r.id
  ) t);
end;
$$;
revoke all on function public.music_board(text,text,bigint,text,text,text,text) from public;
grant execute on function public.music_board(text,text,bigint,text,text,text,text) to anon,authenticated;
commit;
