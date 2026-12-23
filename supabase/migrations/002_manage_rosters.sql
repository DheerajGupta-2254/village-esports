create or replace function public.update_team_roster(p_registration_id uuid,p_team_name text,p_members jsonb)
returns void language plpgsql security definer set search_path='' as $$
declare r public.registrations%rowtype; t public.tournaments%rowtype; player jsonb; expected integer; idx integer:=0;
begin
 if not public.is_admin() then raise exception 'Administrator access required.'; end if;
 select * into r from public.registrations where id=p_registration_id;
 if not found then raise exception 'Registration not found.'; end if;
 select * into t from public.tournaments where id=r.tournament_id for update;
 select * into r from public.registrations where id=p_registration_id for update;
 if not found or r.status='rejected' then raise exception 'Only active rosters can be edited.'; end if;
 expected:=case t.category when 'solo' then 1 when 'duo' then 2 else 4 end;
 if jsonb_typeof(p_members) is distinct from 'array' or jsonb_array_length(p_members)<>expected or p_team_name is null or length(btrim(p_team_name)) not between 2 and 60 then raise exception 'Invalid team details.'; end if;
 if (select count(distinct btrim(member->>'uid')) from jsonb_array_elements(p_members) member)<>expected then raise exception 'Every player must have a unique UID.'; end if;
 if exists(select 1 from public.registrations other join public.team_members m on m.team_id=other.team_id where other.tournament_id=t.id and other.id<>r.id and other.status<>'rejected' and m.uid in (select btrim(member->>'uid') from jsonb_array_elements(p_members) member)) then raise exception 'A player UID is already registered.'; end if;
 update public.teams set name=btrim(p_team_name) where id=r.team_id;
 delete from public.team_members where team_id=r.team_id;
 for player in select value from jsonb_array_elements(p_members) loop
  insert into public.team_members(team_id,name,mobile,uid,ign,member_order) values(r.team_id,btrim(player->>'name'),btrim(player->>'mobile'),btrim(player->>'uid'),btrim(player->>'ign'),idx);
  idx:=idx+1;
 end loop;
 update public.results set team_name=btrim(p_team_name) where registration_id=r.id;
end;$$;
revoke execute on function public.update_team_roster(uuid,text,jsonb) from public,anon;
grant execute on function public.update_team_roster(uuid,text,jsonb) to authenticated;

