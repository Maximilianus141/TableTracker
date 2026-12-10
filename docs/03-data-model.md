# 03 · Datenmodell

**Status:** Umgesetzt (M0–M8)
**Datenbank:** Supabase Postgres
**Auth:** anonyme Anmeldung (Entscheidung D01)

## 1. Überblick

```
auth.users
   │ 1:1
profiles
   │ 1:n (owner)
parties ──1:n── party_members ──n:1── profiles
   │
   ├──1:n── characters ──1:n── inventory_items
   └──1:n── dice_rolls

item_icon_packs ──1:n── item_icons
```

Eine Party ist der gemeinsame Spielstand. Charaktere gehören zu einer Party und
einem Besitzer. Inventar hängt an einem Charakter; Würfe hängen an der Party.

Grafische Aufbereitung mit Kardinalitäten: [`03a-erm.md`](03a-erm.md).

## 2. Tabellen

### `profiles`

| Feld | Typ | Hinweis |
|---|---|---|
| `id` | `uuid` | PK, FK → `auth.users.id` |
| `display_name` | `text` | Anzeigename |
| `created_at` | `timestamptz` | Default `now()` |

### `parties`

| Feld | Typ | Hinweis |
|---|---|---|
| `id` | `uuid` | PK, Default `gen_random_uuid()` |
| `name` | `text` | z. B. „Die Helden“ |
| `invite_code` | `text` | unique, z. B. `DRAGON-42` |
| `owner_id` | `uuid` | FK → `profiles.id` |
| `created_at` | `timestamptz` | Default `now()` |

### `party_members`

| Feld | Typ | Hinweis |
|---|---|---|
| `id` | `uuid` | PK |
| `party_id` | `uuid` | FK → `parties.id`, `on delete cascade` |
| `user_id` | `uuid` | FK → `profiles.id` |
| `role` | `text` | `player` (Default), optional `gm` für Anzeige |
| `joined_at` | `timestamptz` | Default `now()` |

Unique: `(party_id, user_id)`.

### `characters`

| Feld | Typ | Hinweis |
|---|---|---|
| `id` | `uuid` | PK |
| `party_id` | `uuid` | FK → `parties.id`, `on delete cascade` |
| `owner_id` | `uuid` | FK → `profiles.id` |
| `name` | `text` | Pflicht |
| `class` | `text` | z. B. Krieger |
| `level` | `int` | Default 1 |
| `max_hp` | `int` | ≥ 1 |
| `current_hp` | `int` | 0 … `max_hp` |
| `temp_hp` | `int` | Default 0 |
| `armor_class` | `int` | optional |
| `portrait_url` | `text` | optional, Kamera/Storage |
| `notes` | `text` | optional |
| `updated_at` | `timestamptz` | Trigger, für Last-Write-Wins |
| `created_at` | `timestamptz` | Default `now()` |

### `inventory_items`

| Feld | Typ | Hinweis |
|---|---|---|
| `id` | `uuid` | PK |
| `character_id` | `uuid` | FK → `characters.id`, `on delete cascade` |
| `name` | `text` | Pflicht |
| `category` | `text` | `Waffe`, `Rüstung`, `Trank`, `Ausrüstung`, `Verbrauch`, `Sonstiges` |
| `quantity` | `int` | Default 1, ≥ 1 |
| `description` | `text` | optional |
| `icon` | `text` | optional; ID aus dem Icon-Katalog, sonst Kategorie-Default |
| `equipped` | `boolean` | Default false |
| `updated_at` | `timestamptz` | Trigger |
| `created_at` | `timestamptz` | Default `now()` |

Das Icon ist optional. Ohne Auswahl bestimmt die Kategorie das Standard-Icon;
mit Auswahl wird die ID eines Eintrags aus `item-icons.generated.ts` (Basis-Pack)
oder aus `item_icons` (Remote-Pack) gespeichert. Die Migration
`20261207150000_inventory_icons.sql` ergänzt das Feld idempotent.

### `item_icon_packs` (M8, Could)

| Feld | Typ | Hinweis |
|---|---|---|
| `id` | `text` | PK, z. B. `legacy-runes` |
| `label` | `text` | Anzeigename im Picker |
| `version` | `int` | ≥ 1; Versionswechsel invalidiert den Geräte-Cache |
| `sort_order` | `int` | Reihenfolge im Picker |
| `is_default` | `boolean` | reserviert für künftige Standard-Packs |
| `updated_at` | `timestamptz` | Default `now()` |

### `item_icons` (M8, Could)

| Feld | Typ | Hinweis |
|---|---|---|
| `id` | `text` | PK, z. B. `runes/viking_runes_ansuz` |
| `pack_id` | `text` | FK → `item_icon_packs.id`, `on delete cascade` |
| `group_id` | `text` | Gruppe im Picker, z. B. `runes` |
| `label` | `text` | Such-/Anzeigename |
| `tags` | `text[]` | zusätzliche Suchbegriffe |
| `storage_path` | `text` | Pfad im Bucket `item-icons`, unique |
| `credit` | `text` | Urheberrechtshinweis |
| `sort_order` | `int` | Reihenfolge in der Gruppe |
| `created_at` | `timestamptz` | Default `now()` |

Beide Tabellen sind für authentifizierte Nutzer lesbar; Schreibzugriffe sind auf
`service_role`/Admin beschränkt. Die Bilder liegen im öffentlich lesbaren
Storage-Bucket `item-icons`. Aktuell sind 17 kuratierte Packs mit 1.264 Icons
geseedet. Der Client lädt die Metadaten beim Öffnen des erweiterten Pickers
(paginiert über die Supabase-1000er-Grenze), Bilder erst für das ausgewählte
Pack und cached sie lokal (Preferences + Filesystem bzw. Cache API).

### `dice_rolls` (Should)

| Feld | Typ | Hinweis |
|---|---|---|
| `id` | `uuid` | PK |
| `party_id` | `uuid` | FK → `parties.id` |
| `character_id` | `uuid` | FK → `characters.id`, nullable |
| `expression` | `text` | z. B. `1d20+3` |
| `result` | `int` | Gesamtergebnis |
| `created_at` | `timestamptz` | Default `now()` |

## 3. Indizes und Trigger

- Index auf `party_members(user_id)` und `party_members(party_id)`.
- Index auf `characters(party_id)` und `inventory_items(character_id)`.
- Index auf `dice_rolls(party_id, created_at desc)`.
- `updated_at`-Trigger für `characters` und `inventory_items`.
- `invite_code` unique; Generierung serverseitig (RPC) oder mit Kollisionsprüfung.
- `current_hp <= max_hp` und `current_hp >= 0` als Check Constraint.
- Profil bei neuem `auth.users` per Trigger anlegen.

## 4. Row Level Security

Hilfsfunktion (security definer, stable):

```sql
create or replace function public.is_party_member(p_party uuid)
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.party_members
    where party_id = p_party and user_id = auth.uid()
  );
$$;
```

| Tabelle | Select | Insert | Update | Delete |
|---|---|---|---|---|
| `profiles` | eigenes Profil + Profile der eigenen Parties | via Trigger | eigenes Profil | – |
| `parties` | Mitglieder | authenticated (RPC) | Owner | Owner |
| `party_members` | Mitglieder | via `join_party`-RPC | – | eigenes Verlassen |
| `characters` | Party-Mitglieder | Party-Mitglieder (Owner = self) | Owner | Owner |
| `inventory_items` | Party-Mitglieder des Charakters | Charakter-Owner | Charakter-Owner | Charakter-Owner |
| `dice_rolls` | Party-Mitglieder | Party-Mitglieder | – | – |

**Wichtig:** `join_party(code)` und `create_party(name)` als `security definer`
RPCs, damit der Invite-Code nicht alle Partys offenlegt und Party + Membership
atomar entstehen. Keine `service_role`-Keys im Client.

### 4.1 Verlassen der Gruppe und Leitung

`leave_party(p_party)` kapselt das Verlassen als `security definer`-RPC:

- Die eigene Mitgliedschaft wird entfernt.
- Verlässt der Owner die Gruppe, geht die Gruppenleitung an das am längsten
  dabei seiende Mitglied über.
- Charaktere werden **nicht** übertragen; sie bleiben in der Party. Die
  Parteileitung darf jeden Charakter der Party löschen (zusätzliche
  DELETE-Policy über `is_party_owner(party_id)`).
- Ist der Gehende das letzte Mitglied, wird die Party inklusive Charakteren,
  Inventar und Würfen gelöscht.

Der Client kann `characters.owner_id` nicht auf eine fremde Person setzen;
Eigentum wechselt nicht. `characters` und `parties` sind in der
Realtime-Publication, damit verbleibende Geräte Änderungen sofort sehen.

## 5. Realtime und Polling

- Realtime-Publication für `characters`, `inventory_items`, `dice_rolls` und
  `party_members`.
- Client abonniert Änderungen der aktiven Party.
- **Fallback:** Polling alle 10–15 s, wenn Realtime nicht verfügbar ist oder die
  Verbindung als offline gilt. Polling nur bei sichtbarem Screen.
- Nach Reconnect: Queue flushen, danach einmal vollständig nachladen.

## 6. Offline- und Sync-Modell

- Lokaler Cache (Capacitor Preferences) pro Party: Charaktere, Inventar, letzter
  Sync-Zeitpunkt.
- Schreiboperationen landen zuerst in einer lokalen Queue:
  `{ id, table, operation, payload, created_at }`.
- Bei Verbindung: Queue sequenziell senden; Erfolg entfernt den Eintrag.
- Konfliktstrategie: **Last Write Wins** anhand `updated_at` (Server-Trigger).
  Kein komplexes Merge in dieser Iteration.
- Die UI zeigt Online-/Offline-Status und „zuletzt synchronisiert“.
- Die Queue muss einen App-Neustart überstehen.

## 7. Offene Punkte

- Porträt: Supabase Storage oder lokaler Cache? Kamera ist optional und in dieser
  Iteration **nicht umgesetzt**; `portrait_url` bleibt ungenutzt.
- Anonyme Auth ist umgesetzt und getestet.
- Charaktere/Inventar werden nur vom Owner geschrieben; `role` ist derzeit ein
  Anzeigefeld (keine DM-Schreibrechte).
