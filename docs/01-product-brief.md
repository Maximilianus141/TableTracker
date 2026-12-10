# 01 · Product Brief

**Projekt:** TableTrack
**Modul:** ÜK 335 – Mobile Applikation mit dem Ionic-Framework realisieren
**Autor:** Maximilian Kenner
**Status:** Umgesetzt (M0–M6), Abgabe M7
**Stand:** 10.12.2026

## Pitch

Ein mobiler Charakter- und Gruppen-Tracker für Pen-and-Paper-Runden: HP, Inventar
und Party-Status an einem Ort, live zwischen den Geräten geteilt und offline
weiter nutzbar. Dazu ein Würfelroller und eigene Gegenstände, die Spieler direkt
erfassen.

## Problem

In Pen-and-Paper-Runden werden Werte wie Lebenspunkte, Inventar und Zustände oft
auf Papierbögen, in Chats und in mehreren Tabellen parallel geführt. Das führt zu
veralteten oder widersprüchlichen Werten, Zettelchaos im Kampf und fehlenden
Informationen, sobald jemand offline ist.

## Zielgruppe

- Spieler*innen, die ihren Charakterbogen digital und aktuell halten wollen.
- Spielleiter*innen, die den Überblick über die ganze Gruppe behalten wollen.
- Kleine Runden mit 3–6 Personen, am Tisch oder remote.

## Nutzen

- **Ein gemeinsamer Spielstand** statt widersprüchlicher Zettel.
- **Schnelle Bedienung** unter Zeitdruck: HP mit wenigen Taps anpassen.
- **Offline-First:** lesen und bearbeiten ohne Netz, synchronisieren beim
  Wiederverbinden.
- **Gemeinsames Erlebnis:** Würfe und Statusänderungen sind für die Gruppe sichtbar.
- **Eigene Gegenstände:** Loot und improvisierte Items lassen sich sofort erfassen.

## Scope dieser Iteration

### In Scope

- Party erstellen/beitreten per Invite-Code.
- Charaktere anlegen, bearbeiten, löschen.
- HP schnell anpassen, inkl. temporärer HP und Heilung.
- Inventar mit eigenen Gegenständen (Name, Kategorie, Menge, Beschreibung).
- Würfelroller mit Ausdruck und Historie.
- Live-Abgleich über Supabase Realtime, Polling als Fallback.
- Offline-Nutzung mit lokaler Warteschlange und Sync bei Reconnect.
- Vier Tabs: **Gruppe, Charakter, Inventar, Würfel**; Einstellungen als Sheet.
- Wischen zwischen den Tabs; Tab-Bar bleibt synchron.
- Eigenes Theming (Name, Icon, Splash) und manueller Dark/Light Mode.
- Todesmeldung, wenn ein Charakter der Party auf 0 HP fällt.
- Auswählbare Item-Icons aus einem offline gebündelten Icon-Satz.

### Bewusst nicht in dieser Iteration

- DM-Werkzeuge (Encounter, Monster, Initiative).
- Vollständige Regel-Engine.
- Chat, Sprache, komplexe Mehrspieler-Funktionen.
- Passwort-/OAuth-Login.
- Komplexes Offline-Konflikt-Merge.
- Kamera/Charakterporträts (optional; nicht umgesetzt).

## Erfolgskriterien

### Modul

- Ionic 9 + Angular 22, Capacitor, PWA und Android-APK.
- Mindestens 4 Ansichten.
- Supabase-CRUD.
- Mindestens 3 Geräteschnittstellen.
- Theming mit App-Name, Icon, Splashscreen.
- Manueller Dark Mode.
- Dokumentation mit 5+ User Stories, Storyboard, Datenmodell und KI-Deklaration.

### Produkt

- Zwei Geräte sehen dieselbe HP-Änderung.
- Offline erfasste Änderungen werden nach Reconnect synchronisiert.
- Ein eigener Gegenstand bleibt nach einem Neustart erhalten.
- Die App ist im Kampf mit wenigen Taps bedienbar.

## Quellen

- [`../../Projektarbeit.md`](../../Projektarbeit.md) — vollständige Projektarbeit
- [`../../Storyboard.html`](../../Storyboard.html) — interaktive Mockups
- [`02-requirements.md`](02-requirements.md) — Anforderungen und User Stories
