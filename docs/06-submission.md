# TableTrack — Abschlussdokumentation

**Projekt:** TableTrack — Charakter- und Gruppen-Tracker für Pen-and-Paper-Runden  
**Modul:** ÜK 335 — Mobile Applikation mit dem Ionic-Framework realisieren  
**Autor:** Maximilian Kenner  
**Version:** 1.0.0  
**Stand:** 10.12.2026  
**Repository:** <https://github.com/Maximilianus141/TableTracker>  
**Abgabe:** PWA-Build, Android-Debug-APK und diese Dokumentation  
**PDF:** [06-submission.pdf](06-submission.pdf)  
**Präsentation:** [presentation.html](presentation.html) · [07-presentation.pdf](07-presentation.pdf)

---

## Inhaltsverzeichnis

1. [Projektbeschreibung](#1-projektbeschreibung)
2. [Architektur und Technik](#2-architektur-und-technik)
3. [Funktionen und Screens](#3-funktionen-und-screens)
4. [Datenmodell und Sicherheit](#4-datenmodell-und-sicherheit)
5. [Offline, Sync und Geräteschnittstellen](#5-offline-sync-und-geräteschnittstellen)
6. [Setup und Secrets](#6-setup-und-secrets)
7. [Tests und Verifikation](#7-tests-und-verifikation)
8. [KI-Deklaration](#8-ki-deklaration)
9. [Abgabe-Checkliste](#9-abgabe-checkliste)

---

## 1. Projektbeschreibung

### 1.1 Ausgangslage

In Pen-and-Paper-Runden werden Lebenspunkte, Inventar und Zustände oft auf
Papierbögen, in Chats und in mehreren Tabellen parallel geführt. Im Kampf entsteht
dadurch Zeitdruck, Werte veralten und alle Beteiligten sehen unterschiedliche
Stände. Sobald jemand offline ist, fehlen Informationen ganz.

### 1.2 Lösung

TableTrack bündelt den gemeinsamen Spielstand in einer mobilen App:

- Charaktere mit HP, Rüstung, Stufe und Notizen
- Inventar mit eigenen Gegenständen, auswählbaren Icons und nachladbaren Icon-Packs
- Würfelroller mit Ausdruck und gemeinsamer Historie
- Party per Einladungscode, live über Supabase synchronisiert
- Offline nutzbar, mit lokaler Warteschlange und Sync bei Reconnect
- Todesmeldung, wenn ein Charakter der Party auf 0 HP fällt
- Dark/Light-Modus, Deutsch/Englisch, eigenes Icon und Splashscreen

**Zielgruppe:** Spieler*innen und kleine Runden (3–6 Personen), die ihren
Charakterbogen digital und aktuell halten wollen.

### 1.3 Abgrenzung

TableTrack ist bewusst **kein** vollständiges Regelwerk und **kein** DM-Werkzeug.
Nicht enthalten sind Encounter, Monster, Initiative, Chat, Sprache, Passwort-Login
und komplexes Offline-Konflikt-Merge. Die Kamera für Charakterporträts ist als
optionales Feature vorbereitet, aber nicht umgesetzt.

### 1.4 Umsetzungsstand

Die Milestones M0–M6 sind umgesetzt, auf einem Android-Gerät getestet und
dokumentiert. M7 fasst die Abgabe zusammen; M8 ergänzt den Icon-Store als
Could-have.

| Meilenstein | Inhalt | Status |
|---|---|---|
| M0 | Ionic/Angular-Scaffold, Supabase, RLS, App-Shell | erledigt |
| M1 | Party, Charaktere, HP, Sprache, Swipe | erledigt |
| M2 | Inventar, eigene Items, Icon-Picker | erledigt |
| M3 | Würfelroller und Historie | erledigt |
| M4 | Realtime, Polling, Offline-Cache, Sync-Queue | erledigt |
| M5 | Network, Preferences, Notifications, Theme | erledigt |
| M6 | Icon/Splash/PWA/APK, Dark/Light | erledigt |
| M7 | Dokumentation, Präsentation, Abgabe | erledigt |
| M8 | Remote-Icon-Packs, Geräte-Cache, erweiterter Picker | erledigt |

---

## 2. Architektur und Technik

### 2.1 Stack

| Bereich | Technologie |
|---|---|
| Frontend | Ionic 9, Angular 22, Standalone Components, Signals |
| Native Shell | Capacitor 9 (Android) |
| Backend | Supabase: Postgres, Anonymous Auth, Realtime, RLS |
| Offline | Capacitor Preferences (Cache + persistente Queue) |
| Geräte | `@capacitor/network`, `@capacitor/preferences`, `@capacitor/local-notifications`, `@capacitor/status-bar` |
| PWA | Web App Manifest + eigener Service Worker |

### 2.2 Struktur

```
src/app/
  core/       Supabase, Auth, Netzwerk, Sync, Notifications, Theme, i18n
  features/   party, character, inventory, dice, settings
  shared/ui/  Header, Empty-State
  tabs/       Tab-Shell, Swipe-Directive
supabase/     Migrationen (Schema, RLS, RPCs, Icon-Feld)
public/       Manifest, Service Worker, PWA-Icons
docs/         Planung, Datenmodell, Screens, Abgabe, Präsentation
```

### 2.3 Datenfluss

```
UI (Signals)
  │ lokale, sofortige Änderung
  ▼
Feature-Service ──► Offline-Cache (Preferences)
  │                      ▲
  │                      │ Snapshot beim Start
  ▼                      │
Sync-Queue (Preferences) │
  │ flush bei Online     │
  ▼                      │
Supabase (Postgres/RLS) ─┘
  │ Realtime / Polling
  ▼
andere Geräte
```

Schreiboperationen werden zuerst lokal angewendet und in eine persistente Queue
gelegt. Bei Verbindung wird die Queue sequenziell gesendet; die Konfliktstrategie
ist **Last Write Wins** über `updated_at`. Die Queue übersteht einen App-Neustart.

### 2.4 Sicherheit

- Anonyme Supabase-Authentifizierung; kein Passwort-Flow nötig.
- **Row Level Security ist die Sicherheitsgrenze**, nicht die Client-Filterung.
- `create_party` und `join_party` sind `security definer`-RPCs, damit
  Einladungscodes nicht alle Partys offenlegen.
- Der Client enthält nur den Publishable/Anon-Key; der `service_role`-Key ist
  weder im Repository noch in der App.

---

## 3. Funktionen und Screens

### 3.1 Gruppe

Party-Code, Mitgliederzahl, Charakterliste mit HP-Balken und „Du“-Markierung.
Neue Charaktere und HP-Änderungen erscheinen live über Realtime; bei Problemen
greift Polling.

<img src="assets/screens/party.png" alt="Gruppenübersicht" width="320" />

### 3.2 Charakter

Eigene Charaktere mit HP-Panel, Rüstung, Temp-HP, Schnellbuttons (±1/±5),
vollständigem Heilen sowie Bearbeiten/Löschen. HP bleibt zwischen 0 und Maximum.
Die Party-Leitung kann in der Detailansicht **jeden** Charakter der Gruppe
löschen. Beim Verlassen der Gruppe bleiben Charaktere in der Party; verlässt der
Owner die Gruppe, geht die Leitung an ein verbleibendes Mitglied über.

<img src="assets/screens/character.png" alt="Charakteransicht" width="320" />

### 3.3 Inventar

Vier Spalten mit Gegenstands-Slots, Kategorie-Filter, Detailpanel und
Icon-Picker. 156 Icons aus 16 Gruppen liegen als Basis-Pack offline in der App.
Über **„Weitere Icons ansehen“** lassen sich 17 zusätzliche Packs aus Supabase
Storage nachladen (1.264 kuratierte Icons, davon 1.184 zusätzlich zum Basis-Pack;
insgesamt 1.340 auswählbare Icons).
Der Picker lädt jeweils nur das gewählte Pack, zeigt zunächst 60 Icons pro Pack
und lädt weitere per „Mehr anzeigen“ nach; Suche und Gruppenfilter grenzen die
Auswahl ein. Geladene Bilder werden auf dem Gerät gecacht und bleiben offline
verfügbar. Credits:
[`../src/assets/item-icons/CREDITS.md`](../src/assets/item-icons/CREDITS.md) und
[`../supabase/seed/item-icons/CREDITS.md`](../supabase/seed/item-icons/CREDITS.md).

<img src="assets/screens/inventory.png" alt="Inventar" width="320" />

### 3.4 Würfel

Schnellwürfel (d4–d100, Adv.), eigener Ausdruck wie `1d20+3`, Validierung und
gemeinsame Historie mit Resultat, Charakter und Zeitpunkt. Vorteil/Nachteil
lässt sich als `1d20 adv` / `1d20 dis` oder `2d20kh1` / `2d20kl1` eingeben.

<img src="assets/screens/dice.png" alt="Würfel" width="320" />

### 3.5 Einstellungen

Bottom-Sheet mit Party, Sprache, Darstellung, Benachrichtigungen, Verbindung,
Synchronisation und App-Version. Einstellungen sind kein fünfter Tab.

<img src="assets/screens/settings.png" alt="Einstellungen" width="320" />

### 3.6 Darstellung

Manueller Dark/Light-Modus, persistiert über Preferences. Die Tokens liegen in
`src/theme/variables.scss`; die Auswahl bleibt nach einem Neustart erhalten.
Die App nutzt genau zwei lokal gebündelte Familien: **Inter** für UI/Text und
**Lora** für Titel, Wortmarke und grosse Zahlen.

<img src="assets/screens/party-light.png" alt="Light Mode" width="320" />

### 3.7 Benachrichtigungen

Wenn ein Charakter der Party von über 0 auf 0 HP fällt, erscheint eine lokale
Notification („Charakter gefallen“). Sie wird pro Tod genau einmal ausgelöst.
Die Berechtigung wird erst bei Bedarf angefragt; exact alarms werden bewusst
nicht verwendet.

### 3.8 PWA und Android

- PWA mit Manifest, Icons, Service Worker und Offline-Start der App-Shell.
- Android-Debug-APK mit eigenem Icon, Splashscreen und Todesmeldung.
- Der Start-Splash nutzt das TTRPG-Linienmuster aus
  [`assets/splash-concept.svg`](assets/splash-concept.svg) mit Monogramm und
  Wortmarke. Android 12+ erzwingt einen System-Splash; er zeigt eine
  verkleinerte Version desselben Artworks. Direkt danach übernimmt ein natives
  Vollbild-Splash-Overlay mit dem vollständigen Artwork, das bis zum App-Ready
  sichtbar bleibt und mindestens 700 ms steht. Dadurch entstehen keine leeren
  oder nur teilweise gerenderten Zwischenframes. Im Web ist die Splash-Markup
  inline; der HTML-Splash ist auch im PWA-Build sofort vollständig sichtbar.

---

## 4. Datenmodell und Sicherheit

Das vollständige Modell steht in [`03-data-model.md`](03-data-model.md), das
grafische ERM in [`03a-erm.md`](03a-erm.md).

| Tabelle | Zweck |
|---|---|
| `profiles` | App-Profil, 1:1 zu `auth.users` |
| `parties` | gemeinsamer Spielstand mit Invite-Code |
| `party_members` | Mitgliedschaft und Rolle |
| `characters` | Charakterbogen inkl. HP und `updated_at` |
| `inventory_items` | Gegenstände inkl. `icon` und `equipped` |
| `dice_rolls` | gemeinsame Wurf-Historie |
| `item_icon_packs` | Metadaten der Remote-Icon-Packs inkl. Version |
| `item_icons` | Icon-Katalog mit Gruppe, Tags und Storage-Pfad |

Wichtige Regeln:

- `party_members (party_id, user_id)` ist unique.
- `characters.current_hp` liegt zwischen 0 und `max_hp`; `temp_hp >= 0`.
- `inventory_items.quantity >= 1`.
- `updated_at` wird per Trigger gepflegt und für Last-Write-Wins genutzt.
- Lesen dürfen alle Party-Mitglieder; Schreiben von Charakteren/Inventar nur der
  jeweilige Owner.

---

## 5. Offline, Sync und Geräteschnittstellen

### 5.1 Geräteschnittstellen

| Schnittstelle | Plugin | Einsatz |
|---|---|---|
| Netzwerk | `@capacitor/network` | Online-/Offline-Status, Sync-Trigger |
| Lokale Speicherung | `@capacitor/preferences` | Cache, Queue, Theme, Sprache, Icon-Metadaten |
| Dateien | `@capacitor/filesystem` | Bild-Cache der Remote-Icon-Packs |
| Benachrichtigungen | `@capacitor/local-notifications` | Todesmeldung bei 0 HP |
| Status Bar | `@capacitor/status-bar` | Lesbare Icons im Dark/Light-Modus |
| Kamera | `@capacitor/camera` | optional, **nicht umgesetzt** |

Damit sind die geforderten **drei** Geräteschnittstellen (Network, Preferences,
Notifications) erfüllt; Filesystem und Status Bar kommen als weitere hinzu.

### 5.2 Offline-Flow

1. App startet und zeigt zuerst den lokalen Cache.
2. Änderungen werden sofort lokal angewendet und in die Queue geschrieben.
3. Bei Verbindung wird die Queue sequenziell an Supabase gesendet.
4. Danach wird der Serverstand vollständig nachgeladen.
5. Bei Realtime-Ausfall läuft ein Polling-Fallback (nur sichtbarer Screen).

Getestet: HP ändern, Gegenstand anlegen und Wurf speichern offline; App neu
laden; nach Reconnect waren alle drei Änderungen auf dem Server bestätigt.

---

## 6. Setup und Secrets

### 6.1 Voraussetzungen

- Node.js und npm
- Android Studio mit SDK und Emulator/Gerät
- Supabase-Projekt mit Anonymous Sign-ins
- Optional: Supabase CLI

### 6.2 Lokales Setup

```bash
npm install
cp src/environments/environment.example.ts src/environments/environment.ts
# echte Werte eintragen
npm start
```

PowerShell:

```powershell
Copy-Item src/environments/environment.example.ts src/environments/environment.ts
```

### 6.3 Supabase

- Migrationen liegen in `supabase/migrations/`.
- Bei verbundenem GitHub-Repository werden Migrationen beim Push auf `main`
  angewendet; alternativ `npx supabase db push`.
- **Anonymous Sign-ins** müssen aktiviert sein:
  Dashboard → Authentication → Sign In / Providers → Anonymous sign-ins.
- Benötigte Werte: Project URL und Publishable/Anon Key
  (Dashboard → Project Settings → API).

### 6.4 Secrets

`src/environments/environment.ts` ist **git-ignoriert**. Im Repository liegt nur
`environment.example.ts` mit Platzhaltern. Es werden keine echten Keys in Commits,
Screenshots oder dieser Dokumentation veröffentlicht.

| Wert | Wo |
|---|---|
| `supabaseUrl` | `https://sailtkdsydsabgcqhrxp.supabase.co` |
| `supabaseAnonKey` | Publishable Key; in der Abgabe-ZIP in `environment.ts` bzw. im Supabase-Dashboard |
| `service_role` | **niemals** im Client oder Repository |

Der Publishable/Anon-Key ist ein öffentlicher Client-Key; der Schutz der Daten
erfolgt über RLS. Der `service_role`-Key ist nicht Teil der Abgabe.

### 6.5 Android und PWA

```bash
npm run build
npx cap sync android
cd android
./gradlew assembleDebug
```

APK: `android/app/build/outputs/apk/debug/app-debug.apk`

PWA: `www/` auf einem HTTPS-Host (oder localhost) ausliefern. `npm run test:pwa`
prüft Manifest, Service Worker und Offline-Start.

---

## 7. Tests und Verifikation

### 7.1 Automatisiert

| Prüfung | Ergebnis |
|---|---|
| Lint (ESLint, e2e-Typecheck, Prettier) | grün |
| Unit-Tests (Vitest) | 47 Tests, 18 Dateien |
| E2E-Tests (Playwright, Mobile Chrome) | 8 Tests |
| PWA-Smoke-Test | Manifest, SW, Offline-Shell: grün |
| Produktionsbuild | erfolgreich |
| Android Clean Build | erfolgreich |

Die E2E-Tests prüfen unter anderem Tabs, Sprachwechsel, Swipe (Maus und Touch),
Theme-Persistenz, PWA-Manifest und dass beim Swipe nur die Seite und **nicht** die
Tab-Bar animiert wird.

### 7.2 Manuell

- Zwei Geräte sehen dieselbe HP-Änderung (Realtime + Polling).
- Offline-Änderungen überstehen einen App-Neustart und synchronisieren nach
  Reconnect.
- Besitz-/Löschrechte mit zwei Testnutzern per REST geprüft: Party-Owner löscht
  fremden Charakter, Verlassen überträgt die Leitung, letztes Mitglied löscht
  die Gruppe.
- Todesmeldung erscheint auf dem Android-Gerät inklusive Berechtigungsdialog.
- Icon-Store im Browser geprüft: 17 Packs sichtbar, Pack-Wechsel, Suche,
  „Mehr anzeigen“, Icon wählen, Item speichern, Cache-Write und Offline-Zugriff
  auf das geladene Icon.
- Icon, Splashscreen, Dark/Light-Modus und PWA-Installation geprüft.
- Start-Splash bei blockiertem JavaScript geprüft: Marke und Hintergrund sind
  bereits vor dem App-Boot vollständig sichtbar.
- Android-Splash-Ablauf auf dem Emulator geprüft: System-Splash mit
  Mini-Artwork → natives Vollbild-Overlay → App, ohne leere oder teilweise
  gerenderte Zwischenframes.
- APK auf dem eigenen Android-Gerät installiert und getestet.

### 7.3 Bekannte Grenzen

- Kamera/Porträts sind nicht umgesetzt (optionales Feature).
- Die PWA ist gebaut und lokal getestet, aber nicht dauerhaft öffentlich gehostet.
- Konflikte werden per Last-Write-Wins aufgelöst, nicht inhaltlich gemerged.
- Charaktere/Inventar dürfen nur vom Owner geschrieben werden.

---

## 8. KI-Deklaration

**Verwendete Werkzeuge:** OpenCode Coding-Agent mit DeepSeek V4.1 Flash
(OpenAI-kompatibles Modell), Dezember 2026.

**Einsatzbereiche:**

- Gerüst und Boilerplate für Ionic/Angular/Capacitor
- Codevorschläge, Refactoring und Fehlersuche
- Testfälle, Build-/Doku-Skripte und Markdown-Entwürfe
- Gestaltungsvarianten für Icon/Splash (SVG-Grundlage)
- Formulierungsunterstützung für diese Dokumentation

**Kontrolle und Verantwortung:**

- Alle Anforderungen, Architekturentscheidungen und der fachliche Scope wurden
  vom Autor festgelegt.
- Jede Änderung wurde gelesen, gebaut, gelintet und automatisiert sowie manuell
  getestet. Nicht verifizierte Vorschläge wurden verworfen.
- Es wurden keine echten personenbezogenen Daten und keine Secrets an das
  Modell übergeben.
- Der Autor trägt die Verantwortung für den gesamten eingereichten Code und die
  Dokumentation.

Ort, Datum: __________________________  
Unterschrift: _________________________

---

## 9. Abgabe-Checkliste

- [x] PWA-Build in `www/`
- [x] Android-Debug-APK
- [x] Projektbeschreibung und Titelblatt
- [x] 5+ User Stories (US-01 bis US-10)
- [x] Storyboard/Skizzen und echte Screenshots
- [x] Datenmodell und ERM
- [x] Secrets-/Setup-Abschnitt
- [x] KI-Deklaration
- [x] 5-Minuten-Präsentation
- [x] Frischer Git-Klon gemäss README geprüft
- [x] Abgabe-ZIP mit Klon, APK und Doku erstellt
- [x] PDF-Versionen von Dokumentation und Präsentation
- [ ] Dozent*in als Supabase-Developer eingeladen (extern)
- [ ] PWA dauerhaft gehostet (optional)

