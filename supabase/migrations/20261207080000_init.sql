-- TableTrack initial schema
-- Source of truth: docs/03-data-model.md and docs/03a-erm.md
--
-- Tables: profiles, parties, party_members, characters, inventory_items, dice_rolls
-- Includes: indexes, check constraints, updated_at triggers, RLS policies,
--           create_party() / join_party() RPCs, Realtime publication.

-- ---------------------------------------------------------------------------
-- 1. Tables
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'Abenteurer'
    check (char_length(trim(display_name)) between 1 and 60),
  created_at timestamptz not null default now()
);

create table public.parties (
  id uuid primary key default gen_random_uuid(),
  name text not null
    check (char_length(trim(name)) between 1 and 80),
  -- Generated server-side by create_party(); XXXX-XXXX, no 0/O/1/I.
  invite_code text not null unique
    check (invite_code ~ '^[A-Z0-9]{4}-[A-Z0-9]{4}$'),
  owner_id uuid not null references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now()
);

create table public.party_members (
  id uuid primary key default gen_random_uuid(),
  party_id uuid not null references public.parties (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'player' check (role in ('player', 'gm')),
  joined_at timestamptz not null default now(),
  unique (party_id, user_id)
);

create table public.characters (
  id uuid primary key default gen_random_uuid(),
  party_id uuid not null references public.parties (id) on delete cascade,
  owner_id uuid not null references public.profiles (id) on delete restrict,
  name text not null check (char_length(trim(name)) between 1 and 80),
  "class" text,
  level integer not null default 1 check (level >= 1),
  max_hp integer not null check (max_hp >= 1),
  -- No default: set_character_initial_hp() copies max_hp on insert when omitted.
  current_hp integer not null,
  temp_hp integer not null default 0 check (temp_hp >= 0),
  armor_class integer check (armor_class is null or armor_class >= 0),
  portrait_url text,
  notes text,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint characters_hp_bounds check (current_hp >= 0 and current_hp <= max_hp)
);

create table public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  character_id uuid not null references public.characters (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 120),
  category text not null default 'Sonstiges'
    check (category in ('Waffe', 'Rüstung', 'Trank', 'Ausrüstung', 'Verbrauch', 'Sonstiges')),
  quantity integer not null default 1 check (quantity >= 1),
  description text,
  equipped boolean not null default false,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table public.dice_rolls (
  id uuid primary key default gen_random_uuid(),
  party_id uuid not null references public.parties (id) on delete cascade,
  character_id uuid references public.characters (id) on delete set null,
  expression text not null check (char_length(trim(expression)) between 1 and 100),
  result integer not null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 2. Indexes
-- ---------------------------------------------------------------------------

create index parties_owner_id_idx on public.parties (owner_id);
create index party_members_user_id_idx on public.party_members (user_id);
create index characters_party_id_idx on public.characters (party_id);
create index characters_owner_id_idx on public.characters (owner_id);
create index inventory_items_character_id_idx on public.inventory_items (character_id);
create index dice_rolls_party_created_at_idx on public.dice_rolls (party_id, created_at desc);

-- ---------------------------------------------------------------------------
-- 3. RLS helper functions (security definer, so they bypass RLS themselves)
-- ---------------------------------------------------------------------------

create or replace function public.is_party_member(p_party uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.party_members pm
    where pm.party_id = p_party
      and pm.user_id = (select auth.uid())
  );
$$;

create or replace function public.shares_party_with(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.party_members me
    join public.party_members them on them.party_id = me.party_id
    where me.user_id = (select auth.uid())
      and them.user_id = p_user
  );
$$;

create or replace function public.can_access_character(p_character uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.characters c
    join public.party_members pm on pm.party_id = c.party_id
    where c.id = p_character
      and pm.user_id = (select auth.uid())
  );
$$;

create or replace function public.is_character_owner(p_character uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.characters c
    where c.id = p_character
      and c.owner_id = (select auth.uid())
  );
$$;

create or replace function public.character_in_party(p_character uuid, p_party uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.characters c
    where c.id = p_character
      and c.party_id = p_party
  );
$$;

-- ---------------------------------------------------------------------------
-- 4. Triggers
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger characters_set_updated_at
  before update on public.characters
  for each row execute function public.set_updated_at();

create trigger inventory_items_set_updated_at
  before update on public.inventory_items
  for each row execute function public.set_updated_at();

create or replace function public.set_character_initial_hp()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.current_hp is null then
    new.current_hp := new.max_hp;
  end if;
  return new;
end;
$$;

create trigger characters_set_initial_hp
  before insert on public.characters
  for each row execute function public.set_character_initial_hp();

-- 1:1 profile for every auth user (anonymous sign-ins included).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      nullif(left(trim(new.raw_user_meta_data ->> 'display_name'), 60), ''),
      'Abenteurer'
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- 5. RPCs: party create/join (security definer, atomic, invite codes stay hidden)
-- ---------------------------------------------------------------------------

create or replace function public.generate_invite_code()
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  -- 32 unambiguous characters (no 0/O/1/I). 256 is divisible by 32, no modulo bias.
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_hex text := replace(gen_random_uuid()::text, '-', '');
  v_code text := '';
  v_byte integer;
begin
  for i in 0..7 loop
    v_byte := ('x' || substr(v_hex, i * 2 + 1, 2))::bit(8)::integer;
    v_code := v_code || substr(v_alphabet, (v_byte % 32) + 1, 1);
  end loop;
  return substr(v_code, 1, 4) || '-' || substr(v_code, 5, 4);
end;
$$;

create or replace function public.create_party(p_name text)
returns public.parties
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_name text := left(trim(coalesce(p_name, '')), 80);
  v_party public.parties;
  v_attempt integer := 0;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  if v_name = '' then
    raise exception 'party name required' using errcode = '22023';
  end if;

  -- Safety net if the auth trigger has not created the profile yet.
  insert into public.profiles (id) values (v_user) on conflict (id) do nothing;

  loop
    v_attempt := v_attempt + 1;
    begin
      insert into public.parties (name, invite_code, owner_id)
      values (v_name, public.generate_invite_code(), v_user)
      returning * into v_party;
      exit;
    exception when unique_violation then
      if v_attempt >= 10 then
        raise;
      end if;
    end;
  end loop;

  insert into public.party_members (party_id, user_id, role)
  values (v_party.id, v_user, 'gm');

  return v_party;
end;
$$;

create or replace function public.join_party(p_code text)
returns public.parties
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_code text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  v_party public.parties;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  if length(v_code) = 8 then
    v_code := substr(v_code, 1, 4) || '-' || substr(v_code, 5, 4);
  end if;

  select * into v_party from public.parties p where p.invite_code = v_code;

  if not found then
    raise exception 'invalid invite code' using errcode = 'P0002';
  end if;

  insert into public.profiles (id) values (v_user) on conflict (id) do nothing;

  insert into public.party_members (party_id, user_id)
  values (v_party.id, v_user)
  on conflict (party_id, user_id) do nothing;

  return v_party;
end;
$$;

-- ---------------------------------------------------------------------------
-- 6. Row Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.parties enable row level security;
alter table public.party_members enable row level security;
alter table public.characters enable row level security;
alter table public.inventory_items enable row level security;
alter table public.dice_rolls enable row level security;

-- profiles: own profile plus profiles of users in shared parties.
create policy "profiles_select_self_or_party"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.shares_party_with(id));

create policy "profiles_update_self"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- parties: readable by members, writable by the owner. Insert only via RPC.
create policy "parties_select_members"
  on public.parties for select to authenticated
  using (public.is_party_member(id) or owner_id = (select auth.uid()));

create policy "parties_update_owner"
  on public.parties for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "parties_delete_owner"
  on public.parties for delete to authenticated
  using (owner_id = (select auth.uid()));

-- party_members: insert/update only via RPCs; users can leave on their own.
create policy "party_members_select_members"
  on public.party_members for select to authenticated
  using (public.is_party_member(party_id));

create policy "party_members_delete_self"
  on public.party_members for delete to authenticated
  using (user_id = (select auth.uid()));

-- characters: read by party members, written by the owner.
create policy "characters_select_members"
  on public.characters for select to authenticated
  using (public.is_party_member(party_id));

create policy "characters_insert_owner"
  on public.characters for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and public.is_party_member(party_id)
  );

create policy "characters_update_owner"
  on public.characters for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (
    owner_id = (select auth.uid())
    and public.is_party_member(party_id)
  );

create policy "characters_delete_owner"
  on public.characters for delete to authenticated
  using (owner_id = (select auth.uid()));

-- inventory_items: read by the character's party, written by the character owner.
create policy "inventory_items_select_members"
  on public.inventory_items for select to authenticated
  using (public.can_access_character(character_id));

create policy "inventory_items_insert_owner"
  on public.inventory_items for insert to authenticated
  with check (public.is_character_owner(character_id));

create policy "inventory_items_update_owner"
  on public.inventory_items for update to authenticated
  using (public.is_character_owner(character_id))
  with check (public.is_character_owner(character_id));

create policy "inventory_items_delete_owner"
  on public.inventory_items for delete to authenticated
  using (public.is_character_owner(character_id));

-- dice_rolls: read/insert by party members, immutable afterwards.
create policy "dice_rolls_select_members"
  on public.dice_rolls for select to authenticated
  using (public.is_party_member(party_id));

create policy "dice_rolls_insert_members"
  on public.dice_rolls for insert to authenticated
  with check (
    public.is_party_member(party_id)
    and (
      character_id is null
      or public.character_in_party(character_id, party_id)
    )
  );

-- ---------------------------------------------------------------------------
-- 7. Grants
-- ---------------------------------------------------------------------------

grant usage on schema public to authenticated;

grant select, update on public.profiles to authenticated;
grant select, update, delete on public.parties to authenticated;
grant select, delete on public.party_members to authenticated;
grant select, insert, update, delete on public.characters to authenticated;
grant select, insert, update, delete on public.inventory_items to authenticated;
grant select, insert on public.dice_rolls to authenticated;

-- Policy helpers are only needed by the authenticated role.
revoke all on function public.is_party_member(uuid) from public, anon;
grant execute on function public.is_party_member(uuid) to authenticated;

revoke all on function public.shares_party_with(uuid) from public, anon;
grant execute on function public.shares_party_with(uuid) to authenticated;

revoke all on function public.can_access_character(uuid) from public, anon;
grant execute on function public.can_access_character(uuid) to authenticated;

revoke all on function public.is_character_owner(uuid) from public, anon;
grant execute on function public.is_character_owner(uuid) to authenticated;

revoke all on function public.character_in_party(uuid, uuid) from public, anon;
grant execute on function public.character_in_party(uuid, uuid) to authenticated;

-- Trigger and internal helpers are not part of the Data API.
revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.set_character_initial_hp() from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.generate_invite_code() from public, anon, authenticated;

revoke all on function public.create_party(text) from public, anon;
grant execute on function public.create_party(text) to authenticated;

revoke all on function public.join_party(text) from public, anon;
grant execute on function public.join_party(text) to authenticated;

-- ---------------------------------------------------------------------------
-- 8. Realtime
-- ---------------------------------------------------------------------------

alter table public.characters replica identity full;
alter table public.inventory_items replica identity full;
alter table public.dice_rolls replica identity full;
alter table public.party_members replica identity full;

do $$
begin
  alter publication supabase_realtime add table
    public.characters,
    public.inventory_items,
    public.dice_rolls,
    public.party_members;
exception
  when duplicate_object then null;
end;
$$;
