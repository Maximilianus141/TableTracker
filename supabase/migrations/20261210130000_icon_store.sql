-- M8 icon store: remote icon packs in Supabase Storage.
-- The local 106-icon base pack remains bundled in the app.

create table public.item_icon_packs (
  id text primary key,
  label text not null,
  version integer not null default 1 check (version >= 1),
  sort_order integer not null default 0,
  is_default boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.item_icons (
  id text primary key,
  pack_id text not null references public.item_icon_packs (id) on delete cascade,
  group_id text not null,
  label text not null,
  tags text[] not null default '{}',
  storage_path text not null unique,
  credit text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index item_icons_pack_id_idx on public.item_icons (pack_id);
create index item_icons_group_id_idx on public.item_icons (group_id);

alter table public.item_icon_packs enable row level security;
alter table public.item_icons enable row level security;

create policy "item_icon_packs_select_authenticated"
  on public.item_icon_packs for select to authenticated
  using (true);

create policy "item_icons_select_authenticated"
  on public.item_icons for select to authenticated
  using (true);

grant select on public.item_icon_packs to authenticated;
grant select on public.item_icons to authenticated;
revoke insert, update, delete on public.item_icon_packs from authenticated;
revoke insert, update, delete on public.item_icons from authenticated;

-- Public read bucket; writes remain service-role/admin only.
insert into storage.buckets (id, name, public)
values ('item-icons', 'item-icons', true)
on conflict (id) do update set public = true;

drop policy if exists "item_icons_public_read" on storage.objects;
create policy "item_icons_public_read"
  on storage.objects for select
  using (bucket_id = 'item-icons');

insert into public.item_icon_packs (id, label, version, sort_order, is_default)
values
  ('legacy-runes', 'Runen & Symbole', 1, 1, false),
  ('legacy-weapons-extra', 'Weitere Waffen', 2, 2, false);

insert into public.item_icons (id, pack_id, group_id, label, tags, storage_path, credit, sort_order)
values
  ('runes/phenicien_slate_01', 'legacy-runes', 'symbols', 'Phenicien Slate 01', ARRAY['symbols', 'slate', 'script']::text[], 'runes/phenicien_slate_01.png', 'Ddant1100 — TTRPG LEGACY', 0),
  ('runes/phenicien_slate_02', 'legacy-runes', 'symbols', 'Phenicien Slate 02', ARRAY['symbols', 'slate', 'script']::text[], 'runes/phenicien_slate_02.png', 'Ddant1100 — TTRPG LEGACY', 1),
  ('runes/phenicien_slate_03', 'legacy-runes', 'symbols', 'Phenicien Slate 03', ARRAY['symbols', 'slate', 'script']::text[], 'runes/phenicien_slate_03.png', 'Ddant1100 — TTRPG LEGACY', 2),
  ('runes/phenicien_slate_04', 'legacy-runes', 'symbols', 'Phenicien Slate 04', ARRAY['symbols', 'slate', 'script']::text[], 'runes/phenicien_slate_04.png', 'Ddant1100 — TTRPG LEGACY', 3),
  ('runes/phenicien_slate_05', 'legacy-runes', 'symbols', 'Phenicien Slate 05', ARRAY['symbols', 'slate', 'script']::text[], 'runes/phenicien_slate_05.png', 'Ddant1100 — TTRPG LEGACY', 4),
  ('runes/ugaritic_slate_02', 'legacy-runes', 'symbols', 'Ugaritic Slate 02', ARRAY['symbols', 'slate', 'script']::text[], 'runes/ugaritic_slate_02.png', 'Ddant1100 — TTRPG LEGACY', 5),
  ('runes/ugaritic_slate_06', 'legacy-runes', 'symbols', 'Ugaritic Slate 06', ARRAY['symbols', 'slate', 'script']::text[], 'runes/ugaritic_slate_06.png', 'Ddant1100 — TTRPG LEGACY', 6),
  ('runes/ugaritic_slate_09', 'legacy-runes', 'symbols', 'Ugaritic Slate 09', ARRAY['symbols', 'slate', 'script']::text[], 'runes/ugaritic_slate_09.png', 'Ddant1100 — TTRPG LEGACY', 7),
  ('runes/viking_runes_ansuz', 'legacy-runes', 'runes', 'Viking Runes Ansuz', ARRAY['runes', 'rune', 'viking']::text[], 'runes/viking_runes_ansuz.png', 'Ddant1100 — TTRPG LEGACY', 8),
  ('runes/viking_runes_berkano', 'legacy-runes', 'runes', 'Viking Runes Berkano', ARRAY['runes', 'rune', 'viking']::text[], 'runes/viking_runes_berkano.png', 'Ddant1100 — TTRPG LEGACY', 9),
  ('runes/viking_runes_dagaz', 'legacy-runes', 'runes', 'Viking Runes Dagaz', ARRAY['runes', 'rune', 'viking']::text[], 'runes/viking_runes_dagaz.png', 'Ddant1100 — TTRPG LEGACY', 10),
  ('runes/viking_runes_ehwaz', 'legacy-runes', 'runes', 'Viking Runes Ehwaz', ARRAY['runes', 'rune', 'viking']::text[], 'runes/viking_runes_ehwaz.png', 'Ddant1100 — TTRPG LEGACY', 11),
  ('runes/viking_runes_eihwaz', 'legacy-runes', 'runes', 'Viking Runes Eihwaz', ARRAY['runes', 'rune', 'viking']::text[], 'runes/viking_runes_eihwaz.png', 'Ddant1100 — TTRPG LEGACY', 12),
  ('runes/viking_runes_elhaz', 'legacy-runes', 'runes', 'Viking Runes Elhaz', ARRAY['runes', 'rune', 'viking']::text[], 'runes/viking_runes_elhaz.png', 'Ddant1100 — TTRPG LEGACY', 13),
  ('runes/zodiac_coins_aquarius', 'legacy-runes', 'coins', 'Zodiac Coins Aquarius', ARRAY['coins', 'zodiac', 'symbols']::text[], 'runes/zodiac_coins_aquarius.png', 'Ddant1100 — TTRPG LEGACY', 14),
  ('runes/zodiac_coins_aries', 'legacy-runes', 'coins', 'Zodiac Coins Aries', ARRAY['coins', 'zodiac', 'symbols']::text[], 'runes/zodiac_coins_aries.png', 'Ddant1100 — TTRPG LEGACY', 15),
  ('runes/zodiac_coins_cancer', 'legacy-runes', 'coins', 'Zodiac Coins Cancer', ARRAY['coins', 'zodiac', 'symbols']::text[], 'runes/zodiac_coins_cancer.png', 'Ddant1100 — TTRPG LEGACY', 16),
  ('runes/zodiac_coins_capricorn', 'legacy-runes', 'coins', 'Zodiac Coins Capricorn', ARRAY['coins', 'zodiac', 'symbols']::text[], 'runes/zodiac_coins_capricorn.png', 'Ddant1100 — TTRPG LEGACY', 17),
  ('runes/zodiac_coins_gemini', 'legacy-runes', 'coins', 'Zodiac Coins Gemini', ARRAY['coins', 'zodiac', 'symbols']::text[], 'runes/zodiac_coins_gemini.png', 'Ddant1100 — TTRPG LEGACY', 18),
  ('weapons-extra/brass_bow', 'legacy-weapons-extra', 'weaponsExtra', 'Brass Bow', ARRAY['weapons', 'more weapons', 'waffe']::text[], 'weapons-extra/brass_bow.png', 'Ddant1100 — TTRPG LEGACY', 19),
  ('weapons-extra/brass_dagger', 'legacy-weapons-extra', 'weaponsExtra', 'Brass Dagger', ARRAY['weapons', 'more weapons', 'waffe']::text[], 'weapons-extra/brass_dagger.png', 'Ddant1100 — TTRPG LEGACY', 20),
  ('weapons-extra/brass_mace', 'legacy-weapons-extra', 'weaponsExtra', 'Brass Mace', ARRAY['weapons', 'more weapons', 'waffe']::text[], 'weapons-extra/brass_mace.png', 'Ddant1100 — TTRPG LEGACY', 21),
  ('weapons-extra/brass_scepter', 'legacy-weapons-extra', 'weaponsExtra', 'Brass Scepter', ARRAY['weapons', 'more weapons', 'waffe']::text[], 'weapons-extra/brass_scepter.png', 'Ddant1100 — TTRPG LEGACY', 22),
  ('weapons-extra/brass_sword', 'legacy-weapons-extra', 'weaponsExtra', 'Brass Sword', ARRAY['weapons', 'more weapons', 'waffe']::text[], 'weapons-extra/brass_sword.png', 'Ddant1100 — TTRPG LEGACY', 23),
  ('weapons-extra/damascus_bow', 'legacy-weapons-extra', 'weaponsExtra', 'Damascus Bow', ARRAY['weapons', 'more weapons', 'waffe']::text[], 'weapons-extra/damascus_bow.png', 'Ddant1100 — TTRPG LEGACY', 24),
  ('weapons-extra/damascus_dagger', 'legacy-weapons-extra', 'weaponsExtra', 'Damascus Dagger', ARRAY['weapons', 'more weapons', 'waffe']::text[], 'weapons-extra/damascus_dagger.png', 'Ddant1100 — TTRPG LEGACY', 25),
  ('weapons-extra/damascus_mace', 'legacy-weapons-extra', 'weaponsExtra', 'Damascus Mace', ARRAY['weapons', 'more weapons', 'waffe']::text[], 'weapons-extra/damascus_mace.png', 'Ddant1100 — TTRPG LEGACY', 26),
  ('weapons-extra/damascus_scepter', 'legacy-weapons-extra', 'weaponsExtra', 'Damascus Scepter', ARRAY['weapons', 'more weapons', 'waffe']::text[], 'weapons-extra/damascus_scepter.png', 'Ddant1100 — TTRPG LEGACY', 27),
  ('weapons-extra/emerald_bow', 'legacy-weapons-extra', 'weaponsExtra', 'Emerald Bow', ARRAY['weapons', 'more weapons', 'waffe']::text[], 'weapons-extra/emerald_bow.png', 'Ddant1100 — TTRPG LEGACY', 28),
  ('weapons-extra/emerald_dagger', 'legacy-weapons-extra', 'weaponsExtra', 'Emerald Dagger', ARRAY['weapons', 'more weapons', 'waffe']::text[], 'weapons-extra/emerald_dagger.png', 'Ddant1100 — TTRPG LEGACY', 29),
  ('weapons-extra/emerald_mace', 'legacy-weapons-extra', 'weaponsExtra', 'Emerald Mace', ARRAY['weapons', 'more weapons', 'waffe']::text[], 'weapons-extra/emerald_mace.png', 'Ddant1100 — TTRPG LEGACY', 30),
  ('weapons-extra/emerald_scepter', 'legacy-weapons-extra', 'weaponsExtra', 'Emerald Scepter', ARRAY['weapons', 'more weapons', 'waffe']::text[], 'weapons-extra/emerald_scepter.png', 'Ddant1100 — TTRPG LEGACY', 31),
  ('weapons-extra/geometric_dagger', 'legacy-weapons-extra', 'weaponsExtra', 'Geometric Dagger', ARRAY['weapons', 'more weapons', 'waffe']::text[], 'weapons-extra/geometric_dagger.png', 'Ddant1100 — TTRPG LEGACY', 32),
  ('weapons-extra/geometric_mace', 'legacy-weapons-extra', 'weaponsExtra', 'Geometric Mace', ARRAY['weapons', 'more weapons', 'waffe']::text[], 'weapons-extra/geometric_mace.png', 'Ddant1100 — TTRPG LEGACY', 33),
  ('weapons-extra/geometric_scepter', 'legacy-weapons-extra', 'weaponsExtra', 'Geometric Scepter', ARRAY['weapons', 'more weapons', 'waffe']::text[], 'weapons-extra/geometric_scepter.png', 'Ddant1100 — TTRPG LEGACY', 34);

-- Keep the icon catalogue readable for remaining clients.
do $$
begin
  alter publication supabase_realtime add table public.item_icon_packs;
exception
  when duplicate_object then null;
end;
$$;

do $$
begin
  alter publication supabase_realtime add table public.item_icons;
exception
  when duplicate_object then null;
end;
$$;
