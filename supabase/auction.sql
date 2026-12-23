-- Run once in the Supabase project used by Creative Works.
begin;
create table public.auction_visitors (
  visitor text primary key check (visitor ~ '^[a-f0-9]{32}$'),
  balance integer not null default 100 check (balance >= 0)
);
alter table public.auction_visitors enable row level security;
revoke all on public.auction_visitors from public, anon, authenticated;

create function public.auction_balance(visitor_key text) returns integer
language plpgsql security definer set search_path=''
as $$
begin
  insert into public.auction_visitors(visitor) values(visitor_key)
    on conflict (visitor) do nothing;
  return (select balance from public.auction_visitors where visitor=visitor_key);
end;
$$;
revoke all on function public.auction_balance(text) from public;
grant execute on function public.auction_balance(text) to anon, authenticated;
commit;
