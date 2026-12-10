# 03a · ERM (Entity-Relationship-Modell)

**Status:** Umgesetzt (M0–M6)
**Basis:** [`03-data-model.md`](03-data-model.md) · Supabase Postgres
**Notation:** Crow's Foot (logisches ERM) + Kardinalitätstabelle

![ERM TableTrack](03a-erm.svg)

> Rasterversion für Präsentationen: [`03a-erm.png`](03a-erm.png).
> Der Mermaid-Quelltext steht in Abschnitt 2 und ist die editierbare Vorlage.
> Seit M2 enthält `inventory_items` zusätzlich das optionale Feld `icon`; die
> Grafik zeigt den ursprünglichen Planungsstand.

## 1. Zweck

Das ERM beschreibt die Entitäten, Attribute, Schlüssel und Beziehungen des
TableTrack-Schemas. Es ist die grafische Ergänzung zu den Tabellendefinitionen in
[`03-data-model.md`](03-data-model.md) und dient als Grundlage für Migrationen,
RLS-Policies und die TypeScript-Models.

## 2. Modell in Mermaid

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "1:1"
    PROFILES ||--o{ PARTIES : "besitzt (Owner)"
    PROFILES ||--o{ PARTY_MEMBERS : "nimmt teil"
    PARTIES ||--o{ PARTY_MEMBERS : "hat"
    PARTIES ||--o{ CHARACTERS : "enthält"
    PROFILES ||--o{ CHARACTERS : "besitzt"
    CHARACTERS ||--o{ INVENTORY_ITEMS : "trägt"
    PARTIES ||--o{ DICE_ROLLS : "protokolliert"
    CHARACTERS |o--o{ DICE_ROLLS : "wirft (optional)"

    AUTH_USERS {
        uuid id PK "Supabase Auth, nicht public"
    }
    PROFILES {
        uuid id PK "= auth.users.id"
        text display_name
        timestamptz created_at
    }
    PARTIES {
        uuid id PK
        text name
        text invite_code UK
        uuid owner_id FK
        timestamptz created_at
    }
    PARTY_MEMBERS {
        uuid id PK
        uuid party_id FK
        uuid user_id FK
        text role "player | gm"
        timestamptz joined_at
    }
    CHARACTERS {
        uuid id PK
        uuid party_id FK
        uuid owner_id FK
        text name
        text class
        int level
        int max_hp
        int current_hp
        int temp_hp
        int armor_class
        text portrait_url
        text notes
        timestamptz updated_at
        timestamptz created_at
    }
    INVENTORY_ITEMS {
        uuid id PK
        uuid character_id FK
        text name
        text category
        int quantity
        text description
        text icon "optional"
        boolean equipped
        timestamptz updated_at
        timestamptz created_at
    }
    DICE_ROLLS {
        uuid id PK
        uuid party_id FK
        uuid character_id FK "nullable"
        text expression
        int result
        timestamptz created_at
    }
```

## 3. Entitäten

| Entität | Rolle | Primärschlüssel | Besonderheit |
|---|---|---|---|
| `auth.users` | Supabase-Auth-Benutzer | `id` | Von Supabase verwaltet, nicht im `public`-Schema |
| `profiles` | App-Profil | `id` | 1:1-Erweiterung von `auth.users` |
| `parties` | Gemeinsamer Spielstand | `id` | `invite_code` ist unique |
| `party_members` | Mitgliedschaft | `id` | Assoziationsentität zwischen `profiles` und `parties`; unique `(party_id, user_id)` |
| `characters` | Charakterbogen | `id` | Gehört zu genau einer Party und einem Owner |
| `inventory_items` | Gegenstand | `id` | Gehört zu genau einem Charakter |
| `dice_rolls` | Wurf-Historie | `id` | `character_id` ist optional (Party-Würfe) |

## 4. Beziehungen und Kardinalitäten

| # | Beziehung | Von | Zu | Kardinalität | FK / Auflösung | Löschregel |
|---|---|---|---|---|---|---|
| 1 | Profil erweitert Auth-User | `auth.users` | `profiles` | 1 : 1 | `profiles.id` | `on delete cascade` |
| 2 | Profil besitzt Partys | `profiles` | `parties` | 1 : n | `parties.owner_id` | `restrict` (Owner bleibt erhalten) |
| 3 | Profil ist Mitglied in Partys | `profiles` | `parties` | n : m | `party_members` (`party_id`, `user_id`) | `cascade` über Party |
| 4 | Party enthält Charaktere | `parties` | `characters` | 1 : n | `characters.party_id` | `on delete cascade` |
| 5 | Profil besitzt Charaktere | `profiles` | `characters` | 1 : n | `characters.owner_id` | `restrict` |
| 6 | Charakter trägt Inventar | `characters` | `inventory_items` | 1 : n | `inventory_items.character_id` | `on delete cascade` |
| 7 | Party protokolliert Würfe | `parties` | `dice_rolls` | 1 : n | `dice_rolls.party_id` | `on delete cascade` |
| 8 | Charakter wirft (optional) | `characters` | `dice_rolls` | 1 : n (character_id nullable) | `dice_rolls.character_id` | `on delete set null` |

### Kardinalität lesen (Crow's Foot)

```
││  genau eins          │o  null oder eins
o{  null oder mehrere   |{  ein oder mehrere
```

Beispiel `PARTIES ||--o{ CHARACTERS`: Eine Party enthält null bis viele
Charaktere; jeder Charakter gehört zu genau einer Party.

Löschregeln, die in [`03-data-model.md`](03-data-model.md) nicht explizit
festgelegt sind, sind hier als Umsetzungsvorschlag dokumentiert.

## 5. Integritätsregeln

- Alle Primärschlüssel sind `uuid` (Default `gen_random_uuid()`).
- `parties.invite_code` ist unique und wird serverseitig erzeugt (RPC).
- `party_members (party_id, user_id)` ist unique – keine Doppelmitgliedschaft.
- `characters.current_hp` liegt zwischen `0` und `max_hp`; `temp_hp >= 0`.
- `characters.level >= 1`, `inventory_items.quantity >= 1`.
- `party_members.role` ist `player` oder `gm` (Check Constraint).
- `updated_at` wird per Trigger gepflegt (Last-Write-Wins für den Sync).
- `portrait_url` zeigt auf ein Storage-Objekt (kein FK, optional).

## 6. Zusammenspiel mit RLS

Der Zugriffspfad für Policies ist:

```
auth.uid() → profiles.id → party_members.party_id → characters / inventory_items / dice_rolls
```

`party_members` ist damit nicht nur Datenmodell, sondern die zentrale
Berechtigungsbrücke: Wer Mitglied einer Party ist, darf deren Charaktere, Inventar
und Würfe lesen. Schreibrechte für Charaktere und Inventar liegen zusätzlich beim
jeweiligen `owner_id` (siehe [`03-data-model.md`](03-data-model.md), Abschnitt 4).

## 7. Annahmen und Abgrenzung

- `auth.users` ist nur zur Vollständigkeit eingezeichnet; die App arbeitet gegen
  `public.profiles`.
- Partys können nicht ohne Owner existieren. Wird ein Profil gelöscht, müssen
  zuerst Owner-Rollen übergeben oder Partys gelöscht werden (`restrict`).
- `dice_rolls.character_id` ist `null` bei Party-Würfen ohne Charakterbezug.
- Kampagnen, Monster und Encounter sind bewusst nicht Teil dieses Modells.
