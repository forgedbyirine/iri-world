-- Run once after bidding.sql. Preserve active holds and seed the known leading bids.
begin;
create table public.auction_status (
  poster text primary key, status text not null check(status in ('open','accepted','closed','sold')),
  revision bigint not null
);
create table public.auction_history (
  id bigint generated always as identity primary key,
  poster text not null, bidder text not null references public.auction_names(visitor),
  amount integer not null
);
create index history_by_poster on public.auction_history(poster,id desc);
alter table public.auction_status enable row level security;
alter table public.auction_history enable row level security;
revoke all on public.auction_status,public.auction_history from public,anon,authenticated;
lock table public.auction_lots in share row exclusive mode;
insert into public.auction_status select poster,'open',bids from public.auction_lots;
insert into public.auction_history(poster,bidder,amount) select poster,leader,amount from public.auction_lots;

-- The existing transaction remains the only implementation of bidding and outbidding.
alter function public.auction_state(text,jsonb) rename to auction_bid_internal;
revoke all on function public.auction_bid_internal(text,jsonb) from public,anon,authenticated;
create function public.auction_state(visitor_key text, bid jsonb default null)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare
  p text := bid->>'poster';
  op text := bid->>'action';
  admin boolean := coalesce(public.is_diary_owner(),false);
  phase text;
  rev bigint;
  prior public.auction_lots%rowtype;
  problem text;
begin
  if bid is not null then
    if op is not null and not admin then raise exception 'Owner only' using errcode='42501'; end if;
    if p is null or p !~ '^([0-9]|1[0-4]|[0-9]{1,10}-[0-9]{1,10}-[0-9]{1,10})$' then
      raise exception 'Invalid poster';
    end if;
    lock table public.auction_lots in share row exclusive mode;
    select status,revision into phase,rev from public.auction_status where poster=p;
    phase:=coalesce(phase,'open');
    rev:=coalesce(rev,0);
    select * into prior from public.auction_lots where poster=p;
    if (op is not null or bid ? 'revision') and (bid->>'revision') is distinct from rev::text then
      problem:='Auction changed. Check the latest bid.';
    elsif op is null then
      if phase<>'open' then problem:='Bidding is closed.';
      else
        problem:=public.auction_bid_internal(visitor_key,bid)->>'error';
        if problem is null then
          insert into public.auction_history(poster,bidder,amount) values(p,visitor_key,(bid->>'amount')::integer);
        end if;
      end if;
    elsif op='accept' and phase='open' and prior.leader is not null then phase:='accepted';
    elsif op='sell' and phase='accepted' and prior.leader is not null then phase:='sold';
    elsif op='reopen' and phase in ('closed','accepted') then phase:='open';
    elsif op='reset' or (op='close' and phase in ('open','accepted')) then
      update public.auction_visitors set balance=balance+prior.amount where visitor=prior.leader;
      delete from public.auction_lots where poster=p;
      if op='reset' then
        phase:='open';
        delete from public.auction_history where poster=p;
      else phase:='closed';
      end if;
    else problem:='Action unavailable.';
    end if;
    if problem is null then
      insert into public.auction_status values(p,phase,rev+1)
        on conflict(poster) do update set status=excluded.status,revision=excluded.revision;
    end if;
  end if;
  insert into public.auction_visitors(visitor) values(visitor_key) on conflict do nothing;
  return (select jsonb_build_object('balance',v.balance,'nickname',n.nickname,'error',problem,
    'lots',coalesce((select jsonb_object_agg(s.poster,jsonb_build_object(
      'status',s.status,'revision',s.revision,'amount',coalesce(l.amount,0),'bids',coalesce(l.bids,0),
      'nickname',a.nickname,'own',coalesce(l.leader=visitor_key,false)) ||
      case when admin then jsonb_build_object('history',coalesce((
        select jsonb_agg(jsonb_build_object('nickname',hn.nickname,'amount',h.amount) order by h.id desc)
        from public.auction_history h join public.auction_names hn on hn.visitor=h.bidder
        where h.poster=s.poster),'[]'::jsonb)) else '{}'::jsonb end)
      from public.auction_status s left join public.auction_lots l using(poster)
      left join public.auction_names a on a.visitor=l.leader),'{}'::jsonb))
    from public.auction_visitors v left join public.auction_names n using(visitor)
    where v.visitor=visitor_key);
end;
$$;
revoke all on function public.auction_state(text,jsonb) from public;
grant execute on function public.auction_state(text,jsonb) to anon,authenticated;
commit;
