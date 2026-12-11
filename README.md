# TableTrack

Charakter- und Gruppen-Tracker für Pen-and-Paper-Runden: HP, Inventar und
gemeinsamer Spielstand, live über Supabase und offline nutzbar.

Dies ist die ÜK-335-Projektarbeit von Maximilian Kenner.

## Status

M1 — Party und Charaktere: Gruppe erstellen/beitreten, Charaktere anlegen,
bearbeiten und löschen, HP-Steuerung (±1/±5/Heilen), Temp-HP und RLS-Isolation.
Die Party-Leitung kann jeden Charakter löschen; beim Verlassen bleibt die
Leitung erhalten bzw. geht an ein anderes Mitglied über.
Neue Mitglieder und Charakteränderungen erscheinen live (Supabase Realtime, mit
Polling-Fallback). Zwischen den vier Tabs lässt sich wischen; die Tab-Bar bleibt
synchron. Die Oberfläche ist auf Deutsch und Englisch umschaltbar.

M2 — Inventar: Gegenstände anlegen, bearbeiten, löschen und ausrüsten, mit
Kategorie-Icons, 4-spaltigem Slot-Grid, Filtern und Detailpanel. Pro Gegenstand
lässt sich ein eigenes Icon aus den TTRPG-Legacy-Packs auswählen; Credits stehen
in [`src/assets/item-icons/CREDITS.md`](src/assets/item-icons/CREDITS.md).

M3 — Würfel: Schnellwürfel, eigener Ausdruck (`1d20+3`), Vorteil/Nachteil
(`1d20 adv`/`1d20 dis` oder `2d20kh1`/`2d20kl1`), Validierung und gemeinsame,
live aktualisierte Wurf-Historie über Supabase.

M4 — Live & Offline: Charaktere, Inventar und Würfe werden lokal gecacht.
Änderungen landen in einer persistenten Queue (Capacitor Preferences) und werden
bei Verbindung automatisch nachgesendet. Sync-Status und letzter Sync-Zeitpunkt
stehen in den Einstellungen; Reconnect und Offline-Neustart sind getestet.

M5 — Geräteschnittstellen: Capacitor Network (Status + Sync-Trigger), Preferences
(Cache, Queue, Theme), Local Notifications (Todesmeldung, wenn jemand in der
Party auf 0 HP fällt) und ein manueller
Dark/Light-Modus. Die Kamera für Charakterporträts ist noch offen.

M6 — Theming & Deployment: eigener App-Name, Gold-Monogramm-Icon und
Splashscreen für Web und Android. Die PWA hat ein Manifest, Icons und einen
Service Worker, der die App-Shell offline startet. Dark/Light bleibt manuell
umschaltbar und wird gespeichert.

M7 — Doku & Präsentation: Abschlussdokumentation, KI-Deklaration, echte
Screenshots, 5-Minuten-Präsentation und Abgabe-Checkliste. Einstieg:
[`docs/06-submission.md`](docs/06-submission.md).

M8 — Icon-Store: Die 156 gebündelten Icons bleiben das Offline-Basis-Pack.
Über „Weitere Icons ansehen“ lassen sich 17 zusätzliche Packs aus Supabase
Storage nachladen (1.264 kuratierte Icons, davon 1.184 zusätzlich zum Basis-Pack;
insgesamt 1.340 auswählbare Icons),
pro Pack seitenweise anzeigen, nach Suche/Gruppe filtern und auf dem Gerät cachen
(Capacitor Filesystem bzw. Cache API). Credits:
[`supabase/seed/item-icons/CREDITS.md`](supabase/seed/item-icons/CREDITS.md).

## Stack

- Ionic 9 + Angular 22 (Standalone Components, Signals)
- Capacitor 9 (Android)
- Supabase (Postgres, Auth, Realtime, RLS)

## Voraussetzungen

- Node.js und npm
- Für Android: Android Studio mit SDK und Emulator/Gerät
- Optional: Supabase CLI (`npx supabase ...`, als Dev-Dependency installiert)

## Setup

```bash
npm install
```

Die Supabase-Zugangsdaten gehören **nicht** ins Repository. Beim ersten Start
wird `src/environments/environment.ts` aus der Vorlage erzeugt (mit Platzhaltern);
danach die echten Werte eintragen:

```powershell
Copy-Item src/environments/environment.example.ts src/environments/environment.ts
```

Werte aus dem Supabase-Dashboard unter **Project Settings → API**:

- `supabaseUrl`: Project URL
- `supabaseAnonKey`: Publishable Key (oder der ältere anon Key)

Danach:

```bash
npm start          # http://localhost:4200
npm run build      # Produktionsbuild in www/
```

## Supabase

- Migrationen liegen in `supabase/migrations/`.
- Bei verbundenem GitHub-Repository wendet die Supabase-Integration neue
  Migrationen beim Push auf `main` an.
- Alternativ manuell: `npx supabase db push`.
- Für die App muss **Anonymous Sign-ins** aktiviert sein:
  Dashboard → Authentication → Sign In / Providers → Anonymous sign-ins.

## Sprachen

Die Sprache lässt sich im Einstellungen-Sheet zwischen **Deutsch** und
**English** umschalten und bleibt lokal gespeichert. Die Texte liegen in
`src/app/core/i18n/translations.ts`; TypeScript erzwingt, dass beide Sprachen
dieselben Schlüssel haben.

## PWA

`npm run build` erzeugt `www/` inklusive `manifest.webmanifest`, App-Icons und
`sw.js`. Der Service Worker registriert sich nur im Produktionsbuild und nicht
in der Android-App. Auf einem HTTPS-Host (oder `localhost`) lässt sich
TableTrack über „Zum Startbildschirm hinzufügen“ installieren; die App-Shell
startet auch offline. `npm run test:pwa` baut die App und prüft Manifest,
Service-Worker-Registrierung und Offline-Reload.

## Android

```bash
npm run build
npx cap sync android
npx cap open android
```

Der Repository-Pfad enthält `ÜK335`; deshalb setzt `android/gradle.properties`
`android.overridePathCheck=true`. Ohne diese Zeile verweigert das Android Gradle
Plugin den Build unter Windows.

Die Android-Gradle-Plugin-Version ist in `android/build.gradle` auf **9.2.1**
gepinnt, damit sie zur installierten Android-Studio-Version passt.

Debug-APK nach dem Build:
`android/app/build/outputs/apk/debug/app-debug.apk`.

## Tests

Beim ersten Mal muss Playwright seinen Browser herunterladen:

```bash
npx playwright install chromium
```

## Skripte

| Befehl | Zweck |
|---|---|
| `npm start` | Dev-Server auf Port 4200 |
| `npm run build` | Produktionsbuild nach `www/` |
| `npm run lint` | ESLint, e2e-Typprüfung, Prettier |
| `npm test` | Unit-Tests (Vitest) und E2E-Tests (Playwright) |
| `npm run test:unit` | Nur Unit-Tests |
| `npm run test:e2e` | Nur Playwright-Tests |
| `npm run test:pwa` | Produktionsbuild + Manifest-/Offline-Smoke-Test |
| `npm run assets:generate` | App-Icon, Favicon und Android-Splashes neu erzeugen |
| `npm run docs:pdf` | Abschlussdokumentation und Präsentation als PDF erzeugen |

## Struktur

```
src/app/
  core/       Supabase-Client, Auth, Verbindungsstatus, App-Infos
  features/   party, character, inventory, dice, settings
  shared/ui/  Header und Empty-State
  tabs/       Tab-Shell und Routing
supabase/     Config, Migrationen und Icon-Seed
public/       Manifest, Service Worker, App-Icons
scripts/      Env-, Icon-, Branding- und PWA-Skripte
docs/         Produkt-, Requirements- und Designdokumente
```

## Secrets

`src/environments/environment.ts` ist git-ignoriert. Es wird nur
`environment.example.ts` mit Platzhaltern committet. Der `service_role`-Key
gehört niemals in die App oder ins Repository.

## Dokumentation

- [docs/06-submission.md](docs/06-submission.md) — Abschlussdokumentation,
  Setup/Secrets, Tests und KI-Deklaration
- [docs/06-submission.pdf](docs/06-submission.pdf) — Abschlussdokumentation als PDF
- [docs/presentation.html](docs/presentation.html) — 5-Minuten-Präsentation
- [docs/07-presentation.pdf](docs/07-presentation.pdf) — Präsentation als PDF
- [docs/07-presentation.md](docs/07-presentation.md) — Sprechleitfaden und Demo-Checkliste
- [AGENT.md](AGENT.md) — Arbeitsanweisungen und Architektur
- [docs/01-product-brief.md](docs/01-product-brief.md)
- [docs/02-requirements.md](docs/02-requirements.md)
- [docs/03-data-model.md](docs/03-data-model.md)
- [docs/04-screens-and-navigation.md](docs/04-screens-and-navigation.md)
- [docs/05-plan.md](docs/05-plan.md)
