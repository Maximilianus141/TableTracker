# 05 · Plan

**Status:** M7 umgesetzt; Abgabe bereit
**Aktueller Meilenstein:** M7 — Doku & Präsentation (Abgabe)
**Letzte Änderung:** 10.12.2026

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

- [x] Network: Status + Sync-Trigger.
- [x] Preferences: Cache + Queue + Theme.
- [x] Local Notifications: Todesmeldung, wenn jemand in der Party auf 0 HP fällt.
- [ ] Camera: Porträt (optional; Storage-Entscheidung).

**Akzeptanz:** Mindestens drei Schnittstellen funktionieren auf Android.

**Verifiziert:** Network, Preferences und Notification-Code sind integriert; der
Theme-Toggle wurde im Browser getestet und bleibt nach Reload erhalten. Auf dem
Pixel-Emulator wurde die Todesmeldung ausgelöst („Charakter gefallen“ /
„Ranga ist gefallen.“) und das TableTrack-Benachrichtigungssymbol geprüft.
**Offen:** Kamera ist noch nicht entschieden.

### M6 — Theming & Deployment

- [x] Dark/Light-Tokens, Toggle persistiert (vorgezogen).
- [x] Deutsch/Englisch zur Laufzeit umschaltbar, Auswahl persistiert (vorgezogen).
- [x] App-Name, Icon, Splashscreen.
- [x] PWA-Build.
- [x] APK bauen und im Emulator/Gerät testen.
- [x] Aufräumen, Lint/Build/Tests.

**Akzeptanz:** APK installierbar; PWA ladbar; Theming sichtbar; Dark Mode
funktioniert.

**Verifiziert:** TableTrack-Name, Gold-Monogramm-Icon, Splashscreen und
Benachrichtigungssymbol sind in Web und Android eingebaut. Der Start-Splash
nutzt das Konzept aus `docs/assets/splash-concept.svg` (TTRPG-Linienmuster) mit
Monogramm und Wortmarke. Der von Android 12+ erzwungene System-Splash wird mit
transparentem Icon und gleicher Hintergrundfarbe unsichtbar gehalten; der
gebrandete HTML-Splash ist dadurch die erste sichtbare Ebene. Der zusätzliche
native Vollbild-Splash wurde entfernt. Der Web-Splash ist inline und lädt seine
Bilder vor. Die APK wurde auf dem Pixel-Emulator installiert,
Launcher-Icon und Splashscreen geprüft, die App gestartet und eine Test- sowie
Todesbenachrichtigung angezeigt. Der PWA-Build liefert Manifest, Icons und
Service Worker; `npm run test:pwa` bestätigt den Offline-Start der App-Shell.
8 E2E-Tests, Lint und Produktionsbuild sind grün.

### M7 — Doku & Präsentation

- [x] Titelblatt, Projektbeschreibung, Secrets-Abschnitt.
- [x] 5+ User Stories (US-01…US-10).
- [x] Storyboard/Skizzen (echte Screenshots + Mockups).
- [x] Datenmodell.
- [x] KI-Deklaration.
- [x] 5-Minuten-Präsentation.
- [x] ZIP `vorname-nachname-m335.zip` mit frischem Git-Klon + APK + Doku.

**Akzeptanz:** Abgabe vollständig; frischer Klon ist gemäss README lauffähig.

**Verifiziert:** [`06-submission.md`](06-submission.md) enthält Titelblatt,
Beschreibung, Setup/Secrets, Testübersicht und KI-Deklaration. Die
[`presentation.html`](presentation.html) ist eine lauffähige 9-Folien-Präsentation
mit Sprechleitfaden in [`07-presentation.md`](07-presentation.md). Echte
Screenshots liegen in `docs/assets/screens/`.

Frischer Klon von Commit `ad75e59`: `npm ci`, Lint, 47 Unit-Tests, 8 E2E-Tests,
Produktionsbuild, PWA-Smoke-Test und Android-Build sind grün. Das Abgabe-ZIP
`../maximilian-kenner-m335.zip` (ca. 78 MB) enthält den Klon, die APK, die
Dokumentation, den PWA-Build und die ursprünglichen Storyboard-Dateien. Die
Abschlussdokumentation liegt zusätzlich als A4-PDF
([`06-submission.pdf`](06-submission.pdf)) und die Präsentation als
[`07-presentation.pdf`](07-presentation.pdf) bei.

### M8 — Icon-Store & Zusatzinhalte (Could-have)

**Ziel:** Icon-Bibliothek erweitern, ohne das App-Paket (APK/PWA) aufzublähen.
Der aktuelle Icon-Satz bleibt als Basis-Pack offline in der App; alle weiteren
Icons liegen in der Datenbank/Storage und werden nur bei Bedarf geladen und auf
dem Gerät gecacht.

- [x] Supabase-Tabellen für den Icon-Katalog anlegen, z. B. `item_icon_packs`
  (`id`, `label`, `version`, `sort_order`, `is_default`) und `item_icons`
  (`id`, `pack_id`, `group_id`, `label`, `tags`, `storage_path`, `credit`,
  `sort_order`); RLS: `select` für authentifizierte Nutzer, Schreiben nur
  service_role/Admin. Umgesetzt in `20261210130000_icon_store.sql`.
- [x] Zusatz-Icons in einen Supabase-Storage-Bucket (`item-icons`, public read)
  auslagern; Dateinamen/IDs kompatibel zu `item-icons.generated.ts` halten,
  damit bestehende Items ihr Icon behalten. 17 kuratierte Packs mit 1.264 Icons
  sind geseedet (u. a. Runen, Waffen, Schwerter, Werkzeug, Bücher, Edelsteine,
  Schätze, Ringe); massenhafte Ring-/Trank-Farbvarianten wurden reduziert.
- [x] Client-Sync: Pack-Metadaten (Version/`updated_at`) beim Öffnen des Pickers
  abrufen und Bilder erst on demand laden (`IconStoreService`).
- [x] Geräte-Cache: Bilder via Capacitor Filesystem (Cache) speichern, auf Web
  über die Cache API; Pack-Versionen + letzter Sync in Preferences; Cache über
  Version invalidieren und veraltete Dateien aufräumen.
- [x] Picker-UI: Button „Weitere Icons ansehen“ am Ende der Icon-Liste; öffnet
  die Zusatz-Packs, zeigt Ladezustand und lädt fehlende Packs nach.
- [x] Erweiterter Filter im Picker: Suche über Label/Tags, Filter nach Pack und
  Gruppe, optional „Nur heruntergeladene“; Kategorie-Vorschlag beibehalten.
- [x] Offline-Verhalten: gecachte Packs bleiben nutzbar; nicht gecachte Icons
  sind ausgegraut, kein harter Fehler. Genutzte Item-Icons werden ebenfalls
  automatisch nachgeladen und gecacht.
- [x] Doku/Testplan aktualisieren: Datenmodell, Credits/Lizenzen der Icon-Packs,
  Bundle-Grösse vorher/nachher prüfen.

**Akzeptanz:** Das App-Paket enthält nur das Basis-Pack; Zusatz-Icons kommen aus
Supabase, werden beim ersten Öffnen geladen und auf dem Gerät gecacht;
„Weitere Icons ansehen“ und der erweiterte Filter funktionieren online sowie
offline mit bereits gecachten Packs. Bestehende Item-Icons bleiben unverändert.

**Umsetzung:** Die 156 gebündelten Icons bleiben das Offline-Basis-Pack. Die
17 Remote-Packs mit 1.264 Icons werden über eine Pack-Liste ausgewählt; jeweils
nur das gewählte Pack wird geladen (60 Icons sichtbar, „Mehr anzeigen“ für den
Rest) und pro Icon im Geräte-Cache abgelegt (Capacitor Filesystem auf Android,
Cache API im Browser). Die Metadaten kommen aus `item_icon_packs`/`item_icons`
und liegen zusätzlich in Preferences; die Client-Abfrage paginiert über die
Supabase-1000er-Grenze. 80 Remote-Icons, die bereits im Basis-Pack vorhanden
sind, werden im Picker nicht doppelt angezeigt. Ein Versionswechsel eines Packs
invalidiert den Bild-Cache. Verifiziert wurde der Ablauf im Browser (online,
Pack-Wechsel, Suche, „Mehr anzeigen“, Cache-Write, Offline-Zugriff) und per
Unit-/Lint-/Build-Lauf; das Android-Paket enthält weiterhin nur das Basis-Pack.

**Hinweis:** Could-have — erst nach M5/M6 umsetzen, wenn Must-haves stehen.

## 2. Risiken

| Risiko | Auswirkung | Gegenmassnahme |
|---|---|---|
| Offline-Sync komplex | hoher Zeitaufwand | Last-Write-Wins; nur Queue + Voll-Reload; kein Merge |
| Realtime instabil | veraltete Werte | Polling-Fallback; Sync-Status sichtbar |
| RLS fehleranfällig | Datenleck/Blockade | Policies pro Party testen; nur `party_members`-Zugriff |
| Zeitbudget | Features unfertig | MoSCoW; Must-haves zuerst; Could-haves streichen |
| Plugin/Emulator | Features nicht testbar | früh auf Gerät testen; Fallbacks (Web APIs) |
| Secrets im Repo | Sicherheitsproblem | `environment.ts` ignorieren; nur Beispiel committed |
| Icon-Store bläht Bundle/Handy | lange Ladezeiten, Speicher voll | Basis-Pack bündeln; Rest aus Storage; Cache mit Version + Aufräumen |

## 3. Testplan

| ID | Test | Erwartung |
|---|---|---|
| T01 | PWA-Build laden | Manifest + Service Worker aktiv; App startet offline; Tabs erreichbar |
| T02 | APK installieren | App startet auf Android |
| T03 | Tabs + Swipe | Wischen und Tap wechseln Seite; Tab-Bar/Dots synchron |
| T04 | Party erstellen/beitreten | Code funktioniert; ungültiger Code zeigt Fehler |
| T05 | Charakter-CRUD | Anlegen/Bearbeiten/Löschen; Pflichtfelder |
| T06 | HP-Grenzen | 0 … Maximum; Heilen über Maximum verhindert |
| T07 | Inventar + eigene Items | Neuer Slot, ausgewählt, Detail korrekt |
| T08 | RLS-Isolation | Fremde Party nicht les-/schreibbar |
| T09 | Offline | Lesen/Bearbeiten offline; Sync nach Reconnect |
| T10 | Realtime/Polling | Zweites Gerät sieht Änderung; Fallback greift |
| T11 | Notification | Todesmeldung erscheint, wenn ein Charakter auf 0 HP fällt |
| T12 | Kamera | Porträt aufnehmen/anzeigen (falls umgesetzt) |
| T13 | Theming | Dark/Light bleibt nach Neustart; Icon/Splash |
| T14 | Würfel | `1d20+3` korrekt; Historie; ungültig → Fehler |
| T15 | Icon-Store online | „Weitere Icons ansehen“ lädt Zusatz-Packs; Filter/Suche Grenzen ein |
| T16 | Icon-Store offline | Gecachte Packs nutzbar; nicht gecachte Packs mit Hinweis, kein Crash |
| T17 | Owner-Löschung | Party-Owner löscht fremden Charakter; Verlassen überträgt nur die Leitung; letztes Mitglied löscht die Party |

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
| D09 | Zusatz-Icons in Supabase, lokal gecacht | Kleines App-Paket, Icons trotzdem offline verfügbar |
| D10 | Eigener schlanker Service Worker statt `@angular/service-worker` | Keine Zusatzabhängigkeit; App-Shell-Cache und Offline-Start genügen |
| D11 | Gold-Monogramm als App-Icon, dunkler Splash mit Wordmark | Passt zu Near-Black + Gold; ein Master-SVG für Web und Android |

## 5. Offene Fragen

- Login: anonym oder simuliert? (Annahme: anonym)
- Abgabedatum und finaler ZIP-Name.
- Supabase-Projekt: wer ist Owner, wer wird Developer?
- Porträt: Supabase Storage oder lokal?
- Icon-Store: Lizenzen/Credits der Zusatz-Packs und maximale Cache-Grösse pro Gerät.

## 6. Nächster Schritt

**Abgabe:** Dokumentation und Präsentation prüfen, ZIP `maximilian-kenner-m335.zip`
mit frischem Klon, APK und Doku einreichen. Optional bleiben Kamera/Porträts und
ein dauerhaftes PWA-Hosting.

## 7. Definition of Done (Projekt)

- Alle Must-have-Requirements erfüllt.
- PWA und APK lauffähig.
- RLS getestet; keine Secrets im Repo.
- Doku vollständig (Titelblatt, Beschreibung, Secrets, 5+ Stories, Storyboard,
  Datenmodell, KI-Deklaration).
- Frischer Git-Klon startet gemäss README.
