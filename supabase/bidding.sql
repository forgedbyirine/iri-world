-- Run after works.sql and auction.sql. The RPC is the only client write path.
begin;
create table public.auction_names (
  visitor text primary key references public.auction_visitors(visitor),
  nickname text not null check (length(nickname) between 1 and 24)
);
create table public.auction_lots (
  poster text primary key,
  leader text not null references public.auction_names(visitor),
  amount integer not null check (amount>0),
  bids integer not null check (bids>0)
);
alter table public.auction_names enable row level security;
alter table public.auction_lots enable row level security;
revoke all on public.auction_names, public.auction_lots from public,anon,authenticated;

create function public.auction_state(visitor_key text, bid jsonb default null)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare
  p text := bid->>'poster';
  nick text := regexp_replace(bid->>'nickname','^\s+|\s+$','','g');
  prior public.auction_lots%rowtype;
  price integer;
  charge integer;
  problem text;
begin
  if bid is not null then
    -- Serialize writes, including competing first bids and bids sharing a wallet.
    -- Plain reads remain concurrent.
    lock table public.auction_lots in share row exclusive mode;
  end if;
  insert into public.auction_visitors(visitor) values(visitor_key) on conflict do nothing;
  if bid is not null then
    select * into prior from public.auction_lots where poster=p;
    if p is null or p !~ '^[0-9-]{1,64}$' or not (
      exists (select 1 from public.creative_works w, lateral jsonb_array_elements(w.content) item
              where w.slot='published' and item->>'id'=p)
      or (p ~ '^([0-9]|1[0-4])$' and not exists (
        select 1 from public.creative_works where slot='published'))
    ) then problem := 'Invalid poster.';
    elsif jsonb_typeof(bid->'amount') is distinct from 'number'
      or bid->>'amount' !~ '^[1-9][0-9]{0,8}$' then
      problem := 'Enter a whole number of coins starting at 1.';
    elsif (bid->>'amount')::integer <= coalesce(prior.amount,0) then
      problem := 'Bid higher than the current bid.';
    elsif not exists (select 1 from public.auction_names where visitor=visitor_key)
      and (jsonb_typeof(bid->'nickname') is distinct from 'string' or length(nick) not between 1 and 24)
      then problem := 'Enter a nickname (1–24 characters).';
    else
      price := (bid->>'amount')::integer;
      charge := price - case when prior.leader=visitor_key then prior.amount else 0 end;
      update public.auction_visitors set balance=balance-charge
        where visitor=visitor_key and balance>=charge;
      if not found then
        problem := 'Not enough coins.';
      else
        if not exists (select 1 from public.auction_names where visitor=visitor_key) then
          insert into public.auction_names values(visitor_key,nick);
        end if;
        if prior.leader<>visitor_key then
          update public.auction_visitors set balance=balance+prior.amount where visitor=prior.leader;
        end if;
        insert into public.auction_lots values(p,visitor_key,price,coalesce(prior.bids,0)+1)
          on conflict (poster) do update set leader=excluded.leader,amount=excluded.amount,bids=excluded.bids;
      end if;
    end if;
  end if;
  return (select jsonb_build_object(
    'balance',v.balance,'nickname',n.nickname,'error',problem,
    'lots',coalesce((select jsonb_object_agg(l.poster,jsonb_build_object(
      'amount',l.amount,'bids',l.bids,'nickname',a.nickname,'own',l.leader=visitor_key))
      from public.auction_lots l join public.auction_names a on a.visitor=l.leader),'{}'::jsonb))
    from public.auction_visitors v left join public.auction_names n using(visitor)
    where v.visitor=visitor_key);
end;
$$;
revoke all on function public.auction_state(text,jsonb) from public;
grant execute on function public.auction_state(text,jsonb) to anon,authenticated;
commit;
