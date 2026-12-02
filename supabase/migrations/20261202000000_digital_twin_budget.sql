begin;

create table if not exists public.digital_twin_daily_usage (
  usage_date date primary key,
  requests integer not null check (requests between 1 and 80)
);

alter table public.digital_twin_daily_usage enable row level security;
revoke all on table public.digital_twin_daily_usage from public, anon, authenticated;
grant select, insert, update on table public.digital_twin_daily_usage to service_role;

create or replace function public.claim_digital_twin_request()
returns boolean
language sql
security invoker
set search_path = ''
as $$
  with claimed as (
    insert into public.digital_twin_daily_usage as usage (usage_date, requests)
    values ((statement_timestamp() at time zone 'Asia/Shanghai')::date, 1)
    on conflict (usage_date) do update
    set requests = usage.requests + 1
    where usage.requests < 80
    returning 1
  )
  select exists (select 1 from claimed);
$$;

revoke all on function public.claim_digital_twin_request() from public, anon, authenticated;
grant execute on function public.claim_digital_twin_request() to service_role;

notify pgrst, 'reload schema';
commit;
