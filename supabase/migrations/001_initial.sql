-- Apply once in a new Supabase project's SQL editor or using supabase db push.
create extension if not exists pgcrypto;
create type public.tournament_category as enum ('solo','duo','squad');
create type public.tournament_status as enum ('draft','upcoming','live','completed');
create type public.registration_status as enum ('pending','approved','rejected');
create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 email text not null, name text not null, role text not null default 'player' check(role in ('player','admin'))
);
create table public.tournaments (
 id uuid primary key default gen_random_uuid(), title text not null check(length(title) between 3 and 100),
 category public.tournament_category not null, description text not null check(length(description) between 10 and 2000),
 starts_at timestamptz not null, map text not null check(length(map) between 2 and 50), max_slots integer not null check(max_slots between 2 and 100),
 prize text not null check(length(prize) between 2 and 100), status public.tournament_status not null default 'draft',
 created_at timestamptz not null default now()
);
create table public.teams (
 id uuid primary key default gen_random_uuid(), tournament_id uuid not null references public.tournaments on delete cascade,
 owner_id uuid not null references public.profiles on delete cascade, name text not null check(length(name) between 2 and 60)
);
create table public.team_members (
 id uuid primary key default gen_random_uuid(), team_id uuid not null references public.teams on delete cascade,
 name text not null check(length(name) between 2 and 80), mobile text not null check(mobile ~ '^[6-9][0-9]{9}$'),
 uid text not null check(uid ~ '^[0-9]{6,15}$'), ign text not null check(length(ign) between 2 and 40),
 member_order integer not null check(member_order between 0 and 3), unique(team_id,uid), unique(team_id,member_order)
);
create table public.registrations (
 id uuid primary key default gen_random_uuid(), tournament_id uuid not null references public.tournaments on delete cascade,
 team_id uuid not null unique references public.teams on delete cascade, owner_id uuid not null references public.profiles on delete cascade,
 status public.registration_status not null default 'pending', created_at timestamptz not null default now()
);
create unique index registrations_active_owner on public.registrations(tournament_id,owner_id) where status <> 'rejected';
create index registrations_tournament_status on public.registrations(tournament_id,status);
create table public.results (
 id uuid primary key default gen_random_uuid(), tournament_id uuid not null references public.tournaments on delete cascade,
 registration_id uuid not null unique references public.registrations on delete cascade, team_name text not null,
 place integer not null check(place between 1 and 100), kills integer not null check(kills between 0 and 1000),
 points integer not null check(points between 0 and 10000), unique(tournament_id,place)
);
create table public.tournament_rooms (
 tournament_id uuid primary key references public.tournaments on delete cascade,
 room_id text not null check(length(room_id) between 1 and 80), password text not null check(length(password) between 1 and 80)
);
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.profiles where id=auth.uid() and role='admin')
$$;
create or replace function public.create_profile() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.profiles(id,email,name) values(new.id,coalesce(new.email,''),left(coalesce(nullif(new.raw_user_meta_data->>'name',''),'Player'),80));
 return new;
end;$$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.create_profile();
alter table public.profiles enable row level security;
alter table public.tournaments enable row level security;
alter table public.teams enable row level security;
alter table public.team_members enable row level security;
alter table public.registrations enable row level security;
alter table public.results enable row level security;
alter table public.tournament_rooms enable row level security;
create policy profiles_select on public.profiles for select to authenticated using(id=auth.uid() or public.is_admin());
create policy tournaments_public on public.tournaments for select using(status<>'draft' or public.is_admin());
create policy tournaments_admin on public.tournaments for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy teams_select on public.teams for select to authenticated using(owner_id=auth.uid() or public.is_admin());
create policy members_select on public.team_members for select to authenticated using(public.is_admin() or exists(select 1 from public.teams t where t.id=team_id and t.owner_id=auth.uid()));
create policy registrations_select on public.registrations for select to authenticated using(owner_id=auth.uid() or public.is_admin());
create policy results_select on public.results for select using(public.is_admin() or exists(select 1 from public.tournaments t where t.id=tournament_id and t.status<>'draft'));
create policy rooms_select on public.tournament_rooms for select to authenticated using(public.is_admin() or exists(select 1 from public.registrations r where r.tournament_id=tournament_rooms.tournament_id and r.owner_id=auth.uid() and r.status='approved'));
create policy rooms_admin on public.tournament_rooms for all to authenticated using(public.is_admin()) with check(public.is_admin());

revoke all on public.profiles,public.tournaments,public.teams,public.team_members,public.registrations,public.results,public.tournament_rooms from anon,authenticated;
grant select on public.tournaments,public.results to anon,authenticated;
grant select on public.profiles,public.teams,public.team_members,public.registrations,public.tournament_rooms to authenticated;
grant insert,update,delete on public.tournaments,public.tournament_rooms to authenticated;
-- The catalog intentionally exposes only available-tournament fields and aggregate counts.
create view public.tournament_catalog as
 select t.*, (select count(*)::integer from public.registrations r where r.tournament_id=t.id and r.status<>'rejected') registered
 from public.tournaments t where t.status<>'draft' or public.is_admin();
revoke all on public.tournament_catalog from anon,authenticated;
grant select on public.tournament_catalog to anon,authenticated;

create or replace function public.register_tournament(p_tournament_id uuid,p_team_name text,p_members jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare t public.tournaments%rowtype; new_team uuid; new_registration uuid; player jsonb; expected integer; idx integer:=0;
begin
 if auth.uid() is null then raise exception 'Sign in to register.'; end if;
 select * into t from public.tournaments where id=p_tournament_id for update;
 if not found or t.status<>'upcoming' or t.starts_at<=now() then raise exception 'Registration is closed.'; end if;
 expected:=case t.category when 'solo' then 1 when 'duo' then 2 else 4 end;
 if jsonb_typeof(p_members) is distinct from 'array' or jsonb_array_length(p_members)<>expected or p_team_name is null or length(btrim(p_team_name)) not between 2 and 60 then raise exception 'Invalid team details.'; end if;
 if (select count(distinct btrim(member->>'uid')) from jsonb_array_elements(p_members) member)<>expected then raise exception 'Every player must have a unique UID.'; end if;
 if exists(select 1 from public.registrations r where r.tournament_id=t.id and r.owner_id=auth.uid() and r.status<>'rejected') then raise exception 'You already have an active registration.'; end if;
 if exists(select 1 from public.registrations r join public.team_members m on m.team_id=r.team_id where r.tournament_id=t.id and r.status<>'rejected' and m.uid in (select btrim(member->>'uid') from jsonb_array_elements(p_members) member)) then raise exception 'A player UID is already registered.'; end if;
 if (select count(*) from public.registrations r where r.tournament_id=t.id and r.status<>'rejected')>=t.max_slots then raise exception 'All slots are filled.'; end if;
 insert into public.teams(tournament_id,owner_id,name) values(t.id,auth.uid(),btrim(p_team_name)) returning id into new_team;
 for player in select value from jsonb_array_elements(p_members) loop
  insert into public.team_members(team_id,name,mobile,uid,ign,member_order) values(new_team,btrim(player->>'name'),btrim(player->>'mobile'),btrim(player->>'uid'),btrim(player->>'ign'),idx);
  idx:=idx+1;
 end loop;
 insert into public.registrations(tournament_id,team_id,owner_id) values(t.id,new_team,auth.uid()) returning id into new_registration;
 return new_registration;
end;$$;

create or replace function public.guard_tournament_update() returns trigger language plpgsql security definer set search_path='' as $$
declare active_count integer;
begin
 select count(*) into active_count from public.registrations where tournament_id=old.id and status<>'rejected';
 if new.max_slots<active_count then raise exception 'Slot count is below active registrations.'; end if;
 if active_count>0 and new.category<>old.category then raise exception 'Cannot change category with active registrations.'; end if;
 return new;
end;$$;
create trigger guard_tournament_update before update on public.tournaments for each row execute function public.guard_tournament_update();

create or replace function public.set_registration_status(p_id uuid,p_status public.registration_status) returns void language plpgsql security definer set search_path='' as $$
declare r public.registrations%rowtype;
begin
 if not public.is_admin() then raise exception 'Administrator access required.'; end if;
 select * into r from public.registrations where id=p_id for update;
 if not found then raise exception 'Registration not found.'; end if;
 if r.status='rejected' and p_status<>'rejected' then raise exception 'Rejected registrations must be resubmitted.'; end if;
 update public.registrations set status=p_status where id=p_id;
 if p_status<>'approved' then delete from public.results where registration_id=p_id; end if;
end;$$;
create or replace function public.upsert_result(p_registration_id uuid,p_place integer,p_kills integer,p_points integer) returns void language plpgsql security definer set search_path='' as $$
declare r public.registrations%rowtype; label text;
begin
 if not public.is_admin() then raise exception 'Administrator access required.'; end if;
 select * into r from public.registrations where id=p_registration_id for update;
 if not found or r.status<>'approved' then raise exception 'Only approved registrations can have results.'; end if;
 select name into label from public.teams where id=r.team_id;
 insert into public.results(tournament_id,registration_id,team_name,place,kills,points) values(r.tournament_id,r.id,label,p_place,p_kills,p_points)
 on conflict(registration_id) do update set place=excluded.place,kills=excluded.kills,points=excluded.points,team_name=excluded.team_name;
end;$$;
revoke execute on function public.register_tournament(uuid,text,jsonb),public.set_registration_status(uuid,public.registration_status),public.upsert_result(uuid,integer,integer,integer) from public,anon;
grant execute on function public.register_tournament(uuid,text,jsonb),public.set_registration_status(uuid,public.registration_status),public.upsert_result(uuid,integer,integer,integer) to authenticated;
revoke execute on function public.create_profile(),public.guard_tournament_update() from public,anon,authenticated;


