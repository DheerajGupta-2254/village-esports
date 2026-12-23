-- Monetary values are integer paise to avoid floating-point rounding.
alter table public.tournaments add column entry_fee_paise integer not null default 0
  check (entry_fee_paise between 0 and 10000000);
create type public.payment_status as enum ('pending','paid','rejected');
alter table public.registrations
  add column entry_fee_paise integer not null default 0 check (entry_fee_paise between 0 and 10000000),
  add column payment_status public.payment_status not null default 'pending';

-- Existing tournaments and registrations were free. Their zero snapshots remain unchanged.
create function village_private.snapshot_registration_fee() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if tg_op='UPDATE' then
    if new.entry_fee_paise is distinct from old.entry_fee_paise then
      raise exception 'Registration entry fee is immutable.';
    end if;
    return new;
  end if;

  select t.entry_fee_paise into new.entry_fee_paise
    from public.tournaments t where t.id=new.tournament_id for update;
  if not found then raise exception 'Tournament not found.'; end if;
  new.payment_status:='pending';
  return new;
end;
$$;
revoke execute on function village_private.snapshot_registration_fee() from public,anon,authenticated;
create trigger snapshot_registration_fee
before insert or update of entry_fee_paise on public.registrations
for each row execute function village_private.snapshot_registration_fee();

-- Preserve all existing view columns and append the new fee. The view continues to respect tournament RLS.
create or replace view public.tournament_catalog with (security_invoker=true) as
select t.id,t.title,t.category,t.description,t.starts_at,t.map,t.max_slots,t.prize,t.status,t.created_at,
  village_private.active_registration_count(t.id) as registered,t.entry_fee_paise
from public.tournaments t;

-- The legacy registration RPC remains compatible and the trigger snapshots its fee too.
-- The new overload also rejects a stale displayed fee in the same transaction as registration.
create function village_private.register_tournament_with_fee(p_tournament_id uuid,p_team_name text,p_members jsonb,p_expected_fee_paise integer)
returns uuid language plpgsql security definer set search_path='' as $$
declare fee integer;
begin
  if auth.uid() is null then raise exception 'Sign in to register.'; end if;
  select entry_fee_paise into fee from public.tournaments where id=p_tournament_id and status<>'draft' for update;
  if not found then raise exception 'Tournament not found.'; end if;
  if p_expected_fee_paise is null or fee<>p_expected_fee_paise then
    raise exception 'The entry fee changed. Refresh the tournament page and review the new fee.';
  end if;
  return village_private.register_tournament(p_tournament_id,p_team_name,p_members);
end;
$$;
revoke execute on function village_private.register_tournament_with_fee(uuid,text,jsonb,integer) from public,anon;
grant execute on function village_private.register_tournament_with_fee(uuid,text,jsonb,integer) to authenticated;
create function public.register_tournament(p_tournament_id uuid,p_team_name text,p_members jsonb,p_expected_fee_paise integer)
returns uuid language sql security invoker set search_path='' as $$
  select village_private.register_tournament_with_fee(p_tournament_id,p_team_name,p_members,p_expected_fee_paise)
$$;
revoke execute on function public.register_tournament(uuid,text,jsonb,integer) from public,anon;
grant execute on function public.register_tournament(uuid,text,jsonb,integer) to authenticated;

-- Registration status is independent from payment status.
-- Ordinary users have no UPDATE grant on registrations; only this admin-checked RPC changes payment status.
create function village_private.set_payment_status(p_id uuid,p_status public.payment_status)
returns void language plpgsql security definer set search_path='' as $$
begin
  if not village_private.is_admin() then raise exception 'Administrator access required.'; end if;
  if p_status is null then raise exception 'Invalid payment status.'; end if;
  update public.registrations set payment_status=p_status where id=p_id;
  if not found then raise exception 'Registration not found.'; end if;
end;
$$;
revoke execute on function village_private.set_payment_status(uuid,public.payment_status) from public,anon;
grant execute on function village_private.set_payment_status(uuid,public.payment_status) to authenticated;
create function public.set_payment_status(p_id uuid,p_status public.payment_status)
returns void language sql security invoker set search_path='' as $$
  select village_private.set_payment_status(p_id,p_status)
$$;
revoke execute on function public.set_payment_status(uuid,public.payment_status) from public,anon;
grant execute on function public.set_payment_status(uuid,public.payment_status) to authenticated;
