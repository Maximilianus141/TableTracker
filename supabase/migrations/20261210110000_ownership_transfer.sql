-- Ownership transfer and safe party leaving.
--
-- Manual transfer: the character owner can hand a character to another current
-- party member.
-- Leaving: the leaving member's characters always move to another member; if the
-- owner leaves, party ownership moves too. If the last member leaves, the party
-- (and its characters) is deleted.

create or replace function public.transfer_character(
  p_character uuid,
  p_new_owner uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_party uuid;
  v_owner uuid;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  if p_new_owner is null or p_new_owner = v_user then
    raise exception 'invalid transfer target' using errcode = '22023';
  end if;

  select c.party_id, c.owner_id
    into v_party, v_owner
    from public.characters c
   where c.id = p_character
   for update;

  if not found then
    raise exception 'character not found' using errcode = 'P0002';
  end if;

  if v_owner <> v_user then
    raise exception 'not character owner' using errcode = '42501';
  end if;

  if not exists (
    select 1
      from public.party_members pm
     where pm.party_id = v_party
       and pm.user_id = p_new_owner
  ) then
    raise exception 'new owner not a party member' using errcode = '22023';
  end if;

  update public.characters
     set owner_id = p_new_owner
   where id = p_character;
end;
$$;

create or replace function public.leave_party(p_party uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_party public.parties;
  v_member_count integer;
  v_new_owner uuid;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  select *
    into v_party
    from public.parties p
   where p.id = p_party
   for update;

  if not found then
    raise exception 'party not found' using errcode = 'P0002';
  end if;

  if not exists (
    select 1
      from public.party_members pm
     where pm.party_id = p_party
       and pm.user_id = v_user
  ) then
    raise exception 'not a party member' using errcode = '42501';
  end if;

  select count(*)
    into v_member_count
    from public.party_members pm
   where pm.party_id = p_party;

  -- Last member: remove the party and everything that belongs to it.
  if v_member_count <= 1 then
    delete from public.parties where id = p_party;
    return null;
  end if;

  if v_party.owner_id = v_user then
    -- Hand leadership to the longest-serving remaining member.
    select pm.user_id
      into v_new_owner
      from public.party_members pm
     where pm.party_id = p_party
       and pm.user_id <> v_user
     order by pm.joined_at, pm.user_id
     limit 1;

    update public.parties
       set owner_id = v_new_owner
     where id = p_party;

    update public.party_members
       set role = 'gm'
     where party_id = p_party
       and user_id = v_new_owner;
  else
    v_new_owner := v_party.owner_id;
  end if;

  -- Every character of the leaving member goes to the new owner.
  update public.characters
     set owner_id = v_new_owner
   where party_id = p_party
     and owner_id = v_user;

  delete from public.party_members
   where party_id = p_party
     and user_id = v_user;

  return v_new_owner;
end;
$$;

revoke all on function public.transfer_character(uuid, uuid) from public, anon;
grant execute on function public.transfer_character(uuid, uuid) to authenticated;

revoke all on function public.leave_party(uuid) from public, anon;
grant execute on function public.leave_party(uuid) to authenticated;

-- Keep the party header/owner state in sync for remaining members.
do $$
begin
  alter publication supabase_realtime add table public.parties;
exception
  when duplicate_object then null;
end;
$$;
