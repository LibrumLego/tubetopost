begin;

-- Allow clearing jobs.post_id when a user deletes a generated post while still
-- requiring completed_at on completed jobs.
do $$
declare
  constraint_name text;
begin
  for constraint_name in
    select conname
    from pg_constraint
    where conrelid = 'public.jobs'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%status%done%'
      and pg_get_constraintdef(oid) ilike '%post_id%is not null%'
  loop
    execute format('alter table public.jobs drop constraint %I', constraint_name);
  end loop;
end $$;

alter table public.jobs
  drop constraint if exists jobs_done_completed_check,
  add constraint jobs_done_completed_check
    check (status <> 'done' or completed_at is not null);

-- Harden delete_post: rate-limit and avoid revealing whether another user's post UUID exists.
create or replace function public.delete_post(p_post_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_post public.posts;
begin
  if v_user is null then
    raise exception using errcode = 'P0001', message = 'UNAUTHENTICATED';
  end if;
  perform public.consume_security_limit(v_user::text, 'post_delete', 20);
  select * into v_post
  from public.posts
  where id = p_post_id and user_id = v_user
  for update;
  if not found then
    return;
  end if;
  -- Clear jobs.post_id first because the deferred FK validates at commit.
  update public.jobs set post_id = null where post_id = p_post_id and user_id = v_user;
  delete from public.posts where id = p_post_id and user_id = v_user;
end;
$$;

-- Avoid burning the global view-count rate-limit budget on non-existent or private slugs.
create or replace function public.increment_view_count(p_slug text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_slug is null or length(p_slug) > 120 or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then
    raise exception using errcode = 'P0013', message = 'INVALID_SLUG';
  end if;
  if not exists (select 1 from public.posts where slug = p_slug and is_public = true) then
    return;
  end if;
  perform public.consume_security_limit('global', 'post_view', 120);
  update public.posts
  set view_count = least(view_count::bigint + 1, 2147483647)::integer
  where slug = p_slug and is_public = true;
end;
$$;

-- Unblock account/job deletion while keeping monthly user attempt/cost accounting
-- (on job deletion) and global provider reservation totals (on account deletion) intact.
do $$
declare
  constraint_name text;
  job_attempts_job_att smallint;
  job_attempts_user_att smallint;
  provider_res_attempt_att smallint;
begin
  select attnum into job_attempts_job_att from pg_attribute
    where attrelid = 'public.job_attempts'::regclass and attname = 'job_id' and not attisdropped;
  select attnum into job_attempts_user_att from pg_attribute
    where attrelid = 'public.job_attempts'::regclass and attname = 'user_id' and not attisdropped;
  select attnum into provider_res_attempt_att from pg_attribute
    where attrelid = 'public.provider_reservations'::regclass and attname = 'attempt_id' and not attisdropped;

  for constraint_name in
    select conname from pg_constraint
    where conrelid = 'public.job_attempts'::regclass
      and confrelid = 'public.jobs'::regclass
      and contype = 'f'
      and conkey = array[job_attempts_job_att]
  loop
    execute format('alter table public.job_attempts drop constraint %I', constraint_name);
  end loop;

  for constraint_name in
    select conname from pg_constraint
    where conrelid = 'public.job_attempts'::regclass
      and confrelid = 'public.profiles'::regclass
      and contype = 'f'
      and conkey = array[job_attempts_user_att]
  loop
    execute format('alter table public.job_attempts drop constraint %I', constraint_name);
  end loop;

  for constraint_name in
    select conname from pg_constraint
    where conrelid = 'public.provider_reservations'::regclass
      and confrelid = 'public.job_attempts'::regclass
      and contype = 'f'
      and conkey = array[provider_res_attempt_att]
  loop
    execute format('alter table public.provider_reservations drop constraint %I', constraint_name);
  end loop;
end $$;

alter table public.job_attempts
  alter column job_id drop not null,
  add constraint job_attempts_job_id_fkey
    foreign key (job_id) references public.jobs(id) on delete set null,
  add constraint job_attempts_user_id_fkey
    foreign key (user_id) references public.profiles(id) on delete cascade;

alter table public.provider_reservations
  alter column attempt_id drop not null,
  add constraint provider_reservations_attempt_id_fkey
    foreign key (attempt_id) references public.job_attempts(id) on delete set null;

-- Explicitly revoke default Supabase EXECUTE grants (anon/authenticated/service_role)
-- across all public functions and re-grant only the minimum required role per RPC.
revoke all on function
  public.set_updated_at(),
  public.handle_new_user(),
  public.enforce_beta_campaign(),
  public.guard_post_content(),
  public.check_job_capacity(uuid),
  public.consume_security_limit(text, text, integer),
  public.claim_job(),
  public.enqueue_job_legacy(text, text),
  public.enqueue_job_before_security(text, text),
  public.retry_job_before_security(uuid),
  public.finalize_job_legacy(uuid, jsonb),
  public.update_post_legacy(uuid, jsonb),
  public.reserve_job_cost_user_limit(uuid, uuid, numeric),
  public.claim_job_by_id_user_limit(uuid, uuid),
  public.beta_status_daily_limits(),
  public.request_beta_pack(text, text, text),
  public.claim_job_by_id(uuid, uuid),
  public.reserve_job_cost(uuid, uuid, numeric),
  public.reserve_beta_provider(uuid, uuid, text, numeric),
  public.finalize_job(uuid, jsonb, uuid),
  public.recover_stale_jobs(),
  public.record_beta_visit(text, text),
  public.increment_view_count(text),
  public.enqueue_job(text, text),
  public.retry_job(uuid),
  public.recover_my_jobs(),
  public.update_post(uuid, jsonb),
  public.delete_post(uuid),
  public.beta_status(),
  public.beta_public_status()
from public, anon, authenticated, service_role;

-- Worker & server-only RPCs
grant execute on function
  public.claim_job_by_id(uuid, uuid),
  public.reserve_job_cost(uuid, uuid, numeric),
  public.reserve_beta_provider(uuid, uuid, text, numeric),
  public.finalize_job(uuid, jsonb, uuid),
  public.recover_stale_jobs(),
  public.record_beta_visit(text, text),
  public.increment_view_count(text)
to service_role;

-- Authenticated user RPCs
grant execute on function
  public.enqueue_job(text, text),
  public.retry_job(uuid),
  public.recover_my_jobs(),
  public.update_post(uuid, jsonb),
  public.delete_post(uuid),
  public.beta_status()
to authenticated;

-- Public status RPC
grant execute on function
  public.beta_public_status()
to anon, authenticated;

-- Ensure sequence permissions remain restricted to service_role only.
revoke all on sequence
  public.usage_logs_id_seq,
  public.provider_reservations_id_seq
from public, anon, authenticated;
grant usage, select on sequence
  public.usage_logs_id_seq,
  public.provider_reservations_id_seq
to service_role;

commit;
