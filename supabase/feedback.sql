-- Run after diary.sql and works.sql. Public reads exclude visitor keys.
begin;
create table public.poster_likes (
  poster text not null, visitor text not null, primary key(poster,visitor)
);
create table public.poster_comments (
  id bigint generated always as identity primary key,
  poster text not null, nickname text not null check(length(nickname)<=32),
  message text not null check(length(btrim(message)) between 1 and 500)
);
create index poster_comment_order on public.poster_comments(poster,id desc);
alter table public.poster_likes enable row level security;
alter table public.poster_comments enable row level security;
revoke all on public.poster_likes,public.poster_comments from public,anon,authenticated;

create function public.poster_feedback(payload jsonb) returns jsonb
language plpgsql security definer set search_path=''
as $$
declare
  p text := payload->>'poster';
  v text := payload->>'visitor';
  op text := payload->>'action';
begin
  if p is null or p !~ '^[0-9-]{1,64}$' or v is null or v !~ '^[a-f0-9]{32}$' then
    raise exception 'Invalid request';
  end if;
  if op='delete' then
    if public.is_diary_owner() is not true then raise exception 'Owner only'; end if;
    delete from public.poster_comments where poster=p and id=(payload->>'id')::bigint;
  elsif op='unlike' then
    delete from public.poster_likes where poster=p and visitor=v;
  elsif op in ('like','comment') then
    if not exists (
      select 1 from public.creative_works w, lateral jsonb_array_elements(w.content) item
      where w.slot='published' and item->>'id'=p
    ) and not (p ~ '^([0-9]|1[0-4])$' and not exists (
      select 1 from public.creative_works where slot='published'
    )) then raise exception 'Unknown poster'; end if;
    if op='like' then
      insert into public.poster_likes values(p,v) on conflict do nothing;
    else
      insert into public.poster_comments(poster,nickname,message)
      values(p,btrim(coalesce(payload->>'nickname','')),btrim(payload->>'message'));
    end if;
  end if;
  return jsonb_build_object(
    'likes',(select count(*) from public.poster_likes where poster=p),
    'liked',exists(select 1 from public.poster_likes where poster=p and visitor=v),
    'comments',coalesce((select jsonb_agg(jsonb_build_object(
      'id',id,'nickname',nickname,'message',message) order by id desc)
      from public.poster_comments where poster=p),'[]'::jsonb)
  );
end;
$$;
revoke all on function public.poster_feedback(jsonb) from public;
grant execute on function public.poster_feedback(jsonb) to anon,authenticated;
commit;
