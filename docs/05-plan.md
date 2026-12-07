# 05 · Plan

**Status:** M4 umgesetzt; Swipe und Sprachumschaltung vorgezogen, Abnahme offen
**Aktueller Meilenstein:** M4 — Live & Offline (Abnahme)
**Letzte Änderung:** 07.12.2026

## 1. Meilensteine

### M0 — Scaffold & Supabase

**Ziel:** Lauffähiges Grundgerüst, noch keine Fachlogik.

- [x] Ionic-App scaffolden (Temp-Ordner, in Repo-Root mergen).
- [x] Angular 22 / Ionic 9 prüfen und ggf. pinnen.
- [x] Git-Repo sauber halten; `.gitignore` prüfen.
- [x] Supabase-Projekt anlegen.
- [ ] Dozent*in als Developer einladen.
- [x] Schema + RLS + RPCs (`create_party`, `join_party`) anlegen.
- [x] `environment.example.ts` + lokale `environment.ts`.
- [x] App-Shell mit vier Tabs und Einstellungen-Sheet.
- [x] `ionic serve` und erster Android-Build.

**Akzeptanz:** App startet im Browser und auf Android; Tabs sind erreichbar;
Supabase-Verbindung steht; keine Secrets im Repo.

**Erledigt für die Abnahme:** Anonymous Sign-ins aktiviert, Partys/Charaktere
und RLS mit zwei Nutzern getestet, Live-Updates und Sprachumschaltung geprüft.
**Offen:** Debug-APK auf einem Gerät/Emulator prüfen und Dozent*in einladen. Die
APK liegt unter `android/app/build/outputs/apk/debug/app-debug.apk`.

### M1 — Party & Charaktere

- [x] Party erstellen/beitreten per Code.
- [x] Charakterliste mit HP.
- [x] Charakter-CRUD.
- [x] HP ±1/±5/Heilen, Temp-HP, Grenzen.
- [x] RLS-Test mit zweiter Party (API-Test mit Fremdnutzer).
- [x] Wischen zwischen den Tabs; Tab-Bar bleibt synchron.

**Akzeptanz:** US-01, US-02, US-03, US-05 erfüllt.

### M2 — Inventar

- [x] Inventar-CRUD.
- [x] Slot-Grid + Detailpanel.
- [x] „Gegenstand“-Sheet mit Kategorie/Menge/Beschreibung.
- [x] Kategorie → Icon.
- [x] Icon-Auswahl pro Gegenstand (TTRPG-Legacy-Packs).
- [x] Leer- und Fehlerzustände.

**Akzeptanz:** US-04 und US-09 erfüllt.

**Verifiziert:** CRUD, Filter, Grid, Detailpanel, Kategorie-Icons und RLS
(Owner schreibt, Mitglied liest) mit zwei Nutzern geprüft.

### M3 — Würfel

- [x] Parser für Ausdrücke wie `1d20+3`.
- [x] Schnellwürfel und Ergebnisanzeige.
- [x] Historie (Supabase, live über Realtime).
- [x] Validierung ungültiger Ausdrücke.

**Akzeptanz:** US-06 erfüllt.

**Verifiziert:** Parser-Unit-Tests, Schnellwürfel, eigener Ausdruck, Vorteil,
Fehlerfall und gemeinsame Historie mit zwei Nutzern geprüft.

### M4 — Live & Offline

- [x] Realtime-Abo für die aktive Party (vorgezogen).
- [x] Polling-Fallback (10–15 s, nur sichtbarer Screen; vorgezogen).
- [x] Lokaler Cache + persistente Sync-Queue.
- [x] Flush bei Reconnect; Last-Write-Wins.
- [x] Online-/Offline- und Sync-Anzeige.

**Akzeptanz:** Zwei Geräte sehen dieselbe HP-Änderung; Offline-Änderung synct
nach Reconnect; Queue übersteht Neustart.

**Verifiziert:** Offline HP geändert, Gegenstand angelegt und Wurf gespeichert;
App offline neu geladen (Cache + Queue blieben erhalten); nach Reconnect wurden
alle drei Änderungen auf dem Server bestätigt.

### M5 — Geräteschnittstellen

- [ ] Network: Status + Sync-Trigger.
- [ ] Preferences: Cache + Queue + Theme.
- [ ] Local Notifications: Low-HP-Warnung.
- [ ] Camera: Porträt (optional; Storage-Entscheidung).

**Akzeptanz:** Mindestens drei Schnittstellen funktionieren auf Android.

### M6 — Theming & Deployment

- [ ] Dark/Light-Tokens, Toggle persistiert.
- [x] Deutsch/Englisch zur Laufzeit umschaltbar, Auswahl persistiert (vorgezogen).
- [ ] App-Name, Icon, Splashscreen.
- [ ] PWA-Build.
- [ ] APK bauen und im Emulator/Gerät testen.
- [ ] Aufräumen, Lint/Build/Tests.

**Akzeptanz:** APK installierbar; PWA ladbar; Theming sichtbar; Dark Mode
funktioniert.

### M7 — Doku & Präsentation

- [ ] Titelblatt, Projektbeschreibung, Secrets-Abschnitt.
- [ ] 5+ User Stories (US-01…US-09).
- [ ] Storyboard/Skizzen.
- [ ] Datenmodell.
- [ ] KI-Deklaration.
- [ ] 5-Minuten-Präsentation.
- [ ] ZIP `vorname-nachname-m335.zip` mit frischem Git-Klon + APK + Doku.

**Akzeptanz:** Abgabe vollständig; frischer Klon ist gemäss README lauffähig.

## 2. Risiken

| Risiko | Auswirkung | Gegenmassnahme |
|---|---|---|
| Offline-Sync komplex | hoher Zeitaufwand | Last-Write-Wins; nur Queue + Voll-Reload; kein Merge |
| Realtime instabil | veraltete Werte | Polling-Fallback; Sync-Status sichtbar |
| RLS fehleranfällig | Datenleck/Blockade | Policies pro Party testen; nur `party_members`-Zugriff |
| Zeitbudget | Features unfertig | MoSCoW; Must-haves zuerst; Could-haves streichen |
| Plugin/Emulator | Features nicht testbar | früh auf Gerät testen; Fallbacks (Web APIs) |
| Secrets im Repo | Sicherheitsproblem | `environment.ts` ignorieren; nur Beispiel committed |

## 3. Testplan

| ID | Test | Erwartung |
|---|---|---|
| T01 | PWA-Build laden | App startet, Tabs erreichbar |
| T02 | APK installieren | App startet auf Android |
| T03 | Tabs + Swipe | Wischen und Tap wechseln Seite; Tab-Bar/Dots synchron |
| T04 | Party erstellen/beitreten | Code funktioniert; ungültiger Code zeigt Fehler |
| T05 | Charakter-CRUD | Anlegen/Bearbeiten/Löschen; Pflichtfelder |
| T06 | HP-Grenzen | 0 … Maximum; Heilen über Maximum verhindert |
| T07 | Inventar + eigene Items | Neuer Slot, ausgewählt, Detail korrekt |
| T08 | RLS-Isolation | Fremde Party nicht les-/schreibbar |
| T09 | Offline | Lesen/Bearbeiten offline; Sync nach Reconnect |
| T10 | Realtime/Polling | Zweites Gerät sieht Änderung; Fallback greift |
| T11 | Notification | Low-HP-Warnung erscheint |
| T12 | Kamera | Porträt aufnehmen/anzeigen (falls umgesetzt) |
| T13 | Theming | Dark/Light bleibt nach Neustart; Icon/Splash |
| T14 | Würfel | `1d20+3` korrekt; Historie; ungültig → Fehler |

## 4. Entscheidungen

| ID | Entscheidung | Begründung |
|---|---|---|
| D01 | Anonyme Supabase-Auth | Login ist keine Modulanforderung; weniger Aufwand |
| D02 | Realtime primär, Polling-Fallback | Live-Gefühl, robust bei Verbindungsproblemen |
| D03 | Last-Write-Wins via `updated_at` | Kein komplexes Merge im Zeitbudget |
| D04 | Vier Tabs + Swipe, Settings als Sheet | Geforderte Ansichten, klare Navigation |
| D05 | Keine DM-Tools | Bewusste Abgrenzung; Fokus auf Spieler/Gruppe |
| D06 | Eigene Items, Kategorie → Icon | Loot direkt erfassbar, kein Star-Schema |
| D07 | Near-Black + Gold, Serif-Display | „Gilded Dark Fantasy“, siehe Mockups |
| D08 | Secrets nur lokal/Beispiel committed | Keine echten Keys im Git |

## 5. Offene Fragen

- Login: anonym oder simuliert? (Annahme: anonym)
- Abgabedatum und finaler ZIP-Name.
- Supabase-Projekt: wer ist Owner, wer wird Developer?
- Finales App-Icon / Splash-Asset.
- Porträt: Supabase Storage oder lokal?

## 6. Nächster Schritt

**M4 abnehmen:** Offline-/Reconnect-Flow auf Gerät/Emulator prüfen. Danach mit
M5 (Geräteschnittstellen) starten.

## 7. Definition of Done (Projekt)

- Alle Must-have-Requirements erfüllt.
- PWA und APK lauffähig.
- RLS getestet; keine Secrets im Repo.
- Doku vollständig (Titelblatt, Beschreibung, Secrets, 5+ Stories, Storyboard,
  Datenmodell, KI-Deklaration).
- Frischer Git-Klon startet gemäss README.
