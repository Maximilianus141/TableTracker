# 07 · 5-Minuten-Präsentation

**Ziel:** In fünf Minuten Problem, Lösung, Architektur und die wichtigsten
Geräte-/Offline-Features zeigen — mit einer kurzen Live-Demo.

**Deck:** [`presentation.html`](presentation.html) (Pfeiltasten/Leertaste,
`F` für Vollbild). Dieses Dokument ist der Sprechleitfaden und die
Vorbereitungs-Checkliste.

## Zeitplan

| Zeit | Slide | Inhalt |
|---|---|---|
| 0:00–0:30 | 1 | Titel, Vorstellung, Einordnung |
| 0:30–1:00 | 2 | Problem und Zielgruppe |
| 1:00–2:10 | 3–5 | Demo: Gruppe → Charakter/HP → Inventar/Würfel |
| 2:10–3:00 | 6 | Architektur: Angular/Ionic, Supabase, RLS |
| 3:00–3:45 | 7 | Offline, Sync, Geräteschnittstellen |
| 3:45–4:20 | 8 | Theming, PWA, APK, Benachrichtigung |
| 4:20–5:00 | 9 | Fazit, Grenzen, Ausblick, Fragen |

## Slides und Sprechnotizen

### Slide 1 — Titel

- TableTrack — Charakter- und Gruppen-Tracker für Pen-and-Paper.
- ÜK 335, Maximilian Kenner, Dezember 2026.
- „Ein gemeinsamer Spielstand statt Zettelchaos.“

### Slide 2 — Problem

- HP, Inventar und Zustände verteilen sich auf Papier, Chats und Tabellen.
- Im Kampf zählt jede Sekunde; Werte veralten; Offline fehlt der Stand.
- Zielgruppe: kleine Runden mit 3–6 Spieler*innen.

### Slide 3 — Gruppe

- Party per Einladungscode, Charakterliste mit HP.
- Live über Supabase Realtime, Polling als Fallback.
- „Du“-Markierung; fremde Charaktere sind lesbar.

### Slide 4 — Charakter und HP

- HP mit ±1/±5/Heilen, Temp-HP, Rüstung.
- Lokale Änderung ist sofort sichtbar; Sync läuft im Hintergrund.
- Todesmeldung bei 0 HP.

### Slide 5 — Inventar und Würfel

- Eigene Gegenstände, Kategorien, Mengen, Icon-Picker.
- 156 Icons offline verfügbar.
- Würfelausdruck `1d20+3`, Verlauf für die ganze Party.

### Slide 6 — Architektur

- Ionic 9 + Angular 22 mit Standalone Components und Signals.
- Capacitor für Android; PWA mit Manifest und Service Worker.
- Supabase Postgres + Anonymous Auth + Realtime; **RLS** als Sicherheitsgrenze.
- Schreiben nur als Owner; Join über `security definer`-RPC.

### Slide 7 — Offline und Geräte

- Cache + persistente Queue in Capacitor Preferences.
- Schreiben offline → Queue → Flush bei Reconnect → Voll-Reload.
- Last-Write-Wins über `updated_at`.
- Network, Preferences, Local Notifications; Status Bar als vierte Schnittstelle.

### Slide 8 — Theming, PWA, APK

- Eigenes Gold-Monogramm, Splash mit TTRPG-Linienmuster.
- Manueller Dark/Light-Modus, persistiert; Deutsch/Englisch.
- PWA offline startbar; Debug-APK auf Android getestet.

### Slide 9 — Fazit

- Erreicht: gemeinsamer, robuster Spielstand mit schneller Bedienung.
- Grenzen: keine Kamera, kein Hosting, kein komplexes Merge.
- Ausblick: Porträts, Icon-Store, mehrere Kampagnen.
- „Fragen?“

## Demo-Checkliste

Vor der Präsentation:

- [ ] Zwei Geräte/Emulator mit derselben Party, ein Gerät mit Internet.
- [ ] Ein Charakter unter 0 HP? Nein: für die Todesmeldung einmal heilen und
      wieder auf 0 setzen.
- [ ] Benachrichtigungsberechtigung erteilt.
- [ ] PWA/APK mit aktueller Version geöffnet.
- [ ] Offline-Test vorbereitet (Flugmodus oder Netzwerk trennen).
- [ ] Deck im Vollbild, Screenshots als Fallback.

## Q&A-Stichpunkte

- **Warum anonyme Auth?** Login ist keine Modulanforderung; RLS schützt Daten.
- **Warum Last-Write-Wins?** Zeitbudget; kein komplexes Merge nötig.
- **Warum eigener Service Worker?** Keine Zusatzabhängigkeit; App-Shell-Cache
  und Offline-Start genügen.
- **Was passiert bei zwei Offline-Geräten?** Die zuletzt synchronisierte
  Änderung gewinnt; die UI zeigt den Serverstand nach dem Reload.
- **Was fehlt?** Kamera/Porträts, dauerhaftes PWA-Hosting und ein Icon-Store für
  Zusatzpakete.
