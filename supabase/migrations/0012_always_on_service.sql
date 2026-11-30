begin;

alter table public.beta_limits
  add column if not exists always_on boolean not null default true;

create or replace function public.enforce_beta_campaign() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  lim public.beta_limits;
  used numeric;
begin
  select * into lim from public.beta_limits where id for update;
  if not found or not lim.enabled then
    raise exception using errcode = 'P0040', message = 'SERVICE_LIMIT';
  end if;
  if lim.always_on then return new; end if;
  if clock_timestamp() < lim.starts_at or clock_timestamp() >= lim.ends_at then
    raise exception using errcode = 'P0040', message = 'SERVICE_LIMIT';
  end if;
  if tg_table_name = 'provider_reservations' then
    select coalesce(sum(amount), 0) into used from public.provider_reservations
      where resource = new.resource and created_at >= lim.starts_at;
    if used + new.amount > (case when new.resource = 'openai_usd'
        then lim.total_openai_usd else lim.total_supadata_credits end) then
      raise exception using errcode = 'P0040', message = 'SERVICE_LIMIT';
    end if;
  end if;
  return new;
end $$;

create or replace function public.beta_public_status() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  lim public.beta_limits;
  t timestamptz := clock_timestamp();
  day_start timestamptz := date_trunc('day', t, 'UTC');
  month_start timestamptz := date_trunc('month', t, 'UTC');
  window_open boolean;
  available boolean := false;
begin
  select * into lim from public.beta_limits where id;
  window_open := found and lim.enabled and (lim.always_on or (t >= lim.starts_at and t < lim.ends_at));
  if window_open then
    select
      coalesce(sum(amount) filter (where resource = 'supadata_credit' and created_at >= day_start), 0) + 2 <= lim.daily_supadata_credits
      and coalesce(sum(amount) filter (where resource = 'supadata_credit' and created_at >= month_start), 0) + 2 <= lim.monthly_supadata_credits
      and coalesce(sum(amount) filter (where resource = 'openai_usd' and created_at >= day_start), 0) < lim.daily_openai_usd
      and coalesce(sum(amount) filter (where resource = 'openai_usd' and created_at >= month_start), 0) < lim.monthly_openai_usd
      and (lim.always_on or (
        coalesce(sum(amount) filter (where resource = 'supadata_credit' and created_at >= lim.starts_at), 0) + 2 <= lim.total_supadata_credits
        and coalesce(sum(amount) filter (where resource = 'openai_usd' and created_at >= lim.starts_at), 0) < lim.total_openai_usd
      ))
    into available from public.provider_reservations
    where created_at >= (case when lim.always_on then month_start else least(month_start, lim.starts_at) end);
  end if;
  return jsonb_build_object(
    'starts_at', lim.starts_at, 'ends_at', lim.ends_at, 'always_on', lim.always_on,
    'daily_credits', lim.daily_supadata_credits, 'monthly_credits', lim.monthly_supadata_credits,
    'total_credits', lim.total_supadata_credits, 'open', window_open, 'available', available
  );
end $$;

create or replace function public.beta_status() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  result jsonb := public.beta_status_daily_limits();
  lim public.beta_limits;
  t timestamptz := clock_timestamp();
  window_open boolean;
  available boolean;
begin
  select * into lim from public.beta_limits where id;
  window_open := found and lim.enabled and (lim.always_on or (t >= lim.starts_at and t < lim.ends_at));
  available := (result->>'available')::boolean and window_open;
  if available and not lim.always_on then
    select coalesce(sum(amount) filter (where resource = 'openai_usd'), 0) < lim.total_openai_usd
      and coalesce(sum(amount) filter (where resource = 'supadata_credit'), 0) + 2 <= lim.total_supadata_credits
    into available from public.provider_reservations where created_at >= lim.starts_at;
  end if;
  return result || jsonb_build_object('available', available, 'ends_at', lim.ends_at,
    'window_open', window_open, 'always_on', lim.always_on);
end $$;

revoke all on function public.enforce_beta_campaign() from public, anon, authenticated, service_role;
revoke all on function public.beta_status() from public, anon, authenticated, service_role;
revoke all on function public.beta_public_status() from public, anon, authenticated, service_role;
grant execute on function public.beta_status() to authenticated;
grant execute on function public.beta_public_status() to anon, authenticated;

commit;
