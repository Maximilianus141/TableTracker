-- Party owners may remove any character in their party.
-- Character transfer is intentionally removed: leaving a party no longer moves
-- character ownership, so the party owner can delete leftover characters.

create or replace function public.is_party_owner(p_party uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.parties p
    where p.id = p_party
      and p.owner_id = (select auth.uid())
  );
$$;

revoke all on function public.is_party_owner(uuid) from public, anon;
grant execute on function public.is_party_owner(uuid) to authenticated;

create policy "characters_delete_party_owner"
  on public.characters for delete to authenticated
  using (public.is_party_owner(party_id));

-- Same leaving rules as before, but characters stay with their owner.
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

  if v_member_count <= 1 then
    delete from public.parties where id = p_party;
    return null;
  end if;

  if v_party.owner_id = v_user then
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

  delete from public.party_members
   where party_id = p_party
     and user_id = v_user;

  return v_new_owner;
end;
$$;

revoke all on function public.leave_party(uuid) from public, anon;
grant execute on function public.leave_party(uuid) to authenticated;

drop function if exists public.transfer_character(uuid, uuid);
