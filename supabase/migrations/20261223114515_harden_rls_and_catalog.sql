-- Keep privileged implementation functions in a schema that is not exposed by the Data API.
create schema if not exists village_private;
revoke all on schema village_private from public;
grant usage on schema village_private to anon, authenticated;

alter function public.is_admin() set schema village_private;
alter function public.create_profile() set schema village_private;
alter function public.guard_tournament_update() set schema village_private;
alter function public.register_tournament(uuid,text,jsonb) set schema village_private;
alter function public.set_registration_status(uuid,public.registration_status) set schema village_private;
alter function public.upsert_result(uuid,integer,integer,integer) set schema village_private;
alter function public.update_team_roster(uuid,text,jsonb) set schema village_private;

revoke execute on function village_private.is_admin() from public;
grant execute on function village_private.is_admin() to anon,authenticated;
-- Compatibility for the existing secured implementation functions' qualified reference.
create function public.is_admin() returns boolean language sql stable security invoker set search_path='' as $$
 select village_private.is_admin()
$$;
revoke execute on function public.is_admin() from public,anon,authenticated;

-- Public RPCs run as the caller; private implementation functions enforce their own role and ownership checks.
create function public.register_tournament(p_tournament_id uuid,p_team_name text,p_members jsonb) returns uuid language sql security invoker set search_path='' as $$
 select village_private.register_tournament(p_tournament_id,p_team_name,p_members)
$$;
create function public.set_registration_status(p_id uuid,p_status public.registration_status) returns void language sql security invoker set search_path='' as $$
 select village_private.set_registration_status(p_id,p_status)
$$;
create function public.upsert_result(p_registration_id uuid,p_place integer,p_kills integer,p_points integer) returns void language sql security invoker set search_path='' as $$
 select village_private.upsert_result(p_registration_id,p_place,p_kills,p_points)
$$;
create function public.update_team_roster(p_registration_id uuid,p_team_name text,p_members jsonb) returns void language sql security invoker set search_path='' as $$
 select village_private.update_team_roster(p_registration_id,p_team_name,p_members)
$$;
revoke execute on function public.register_tournament(uuid,text,jsonb),public.set_registration_status(uuid,public.registration_status),public.upsert_result(uuid,integer,integer,integer),public.update_team_roster(uuid,text,jsonb) from public,anon;
grant execute on function public.register_tournament(uuid,text,jsonb),public.set_registration_status(uuid,public.registration_status),public.upsert_result(uuid,integer,integer,integer),public.update_team_roster(uuid,text,jsonb) to authenticated;

-- An invoker view applies tournament visibility policies. The narrowly scoped count reveals only a total for a visible event.
create function village_private.active_registration_count(p_tournament_id uuid) returns integer language sql stable security definer set search_path='' as $$
 select count(*)::integer from public.registrations r
 where r.tournament_id=p_tournament_id and r.status<>'rejected'
 and exists(select 1 from public.tournaments t where t.id=p_tournament_id and (t.status<>'draft' or village_private.is_admin()))
$$;
revoke execute on function village_private.active_registration_count(uuid) from public;
grant execute on function village_private.active_registration_count(uuid) to anon,authenticated;

create or replace view public.tournament_catalog with (security_invoker=true) as
 select t.*, village_private.active_registration_count(t.id) as registered
 from public.tournaments t;

-- Evaluate the caller identity once per query and retain the original authorization model.
alter policy profiles_select on public.profiles using(id=(select auth.uid()) or (select village_private.is_admin()));
alter policy teams_select on public.teams using(owner_id=(select auth.uid()) or (select village_private.is_admin()));
alter policy members_select on public.team_members using((select village_private.is_admin()) or exists(select 1 from public.teams t where t.id=team_id and t.owner_id=(select auth.uid())));
alter policy registrations_select on public.registrations using(owner_id=(select auth.uid()) or (select village_private.is_admin()));
alter policy results_select on public.results using((select village_private.is_admin()) or exists(select 1 from public.tournaments t where t.id=tournament_id and t.status<>'draft'));
alter policy rooms_select on public.tournament_rooms using((select village_private.is_admin()) or exists(select 1 from public.registrations r where r.tournament_id=tournament_rooms.tournament_id and r.owner_id=(select auth.uid()) and r.status='approved'));
alter policy tournaments_public on public.tournaments using(status<>'draft' or (select village_private.is_admin()));

drop policy tournaments_admin on public.tournaments;
create policy tournaments_admin_insert on public.tournaments for insert to authenticated with check((select village_private.is_admin()));
create policy tournaments_admin_update on public.tournaments for update to authenticated using((select village_private.is_admin())) with check((select village_private.is_admin()));
create policy tournaments_admin_delete on public.tournaments for delete to authenticated using((select village_private.is_admin()));
drop policy rooms_admin on public.tournament_rooms;
create policy rooms_admin_insert on public.tournament_rooms for insert to authenticated with check((select village_private.is_admin()));
create policy rooms_admin_update on public.tournament_rooms for update to authenticated using((select village_private.is_admin())) with check((select village_private.is_admin()));
create policy rooms_admin_delete on public.tournament_rooms for delete to authenticated using((select village_private.is_admin()));

create index if not exists registrations_owner_id_idx on public.registrations(owner_id);
create index if not exists teams_owner_id_idx on public.teams(owner_id);
create index if not exists teams_tournament_id_idx on public.teams(tournament_id);

