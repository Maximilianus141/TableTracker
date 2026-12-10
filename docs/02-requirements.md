# 02 · Requirements

**Status:** Umgesetzt (M0–M6)
**Quelle:** [`../../Projektarbeit.md`](../../Projektarbeit.md), [`01-product-brief.md`](01-product-brief.md)
**Abnahme:** [`06-submission.md`](06-submission.md)

## 1. Modul-Rahmenbedingungen

| Anforderung | Ziel |
|---|---|
| Framework | Ionic 9 + Angular 22, Capacitor |
| Plattformen | PWA und Android-APK |
| Ansichten | mindestens 4 |
| Backend | Supabase mit CRUD-Aktionen |
| Geräteschnittstellen | mindestens 3 von 6 |
| Theming | App-Name, Icon, Splashscreen |
| Darstellung | manueller Dark Mode |
| Doku | 5+ User Stories, Storyboard, Datenmodell, KI-Deklaration |

## 2. Geräteschnittstellen

Vier Schnittstellen sind eingeplant; drei sind Pflicht.

| ID | Schnittstelle | Plugin | Einsatz |
|---|---|---|---|
| DI-01 | Verbindungseigenschaften | `@capacitor/network` | Online-/Offline-Status, Sync auslösen |
| DI-02 | Lokale Speicherung / Offline | `@capacitor/preferences` | Cache und Sync-Queue |
| DI-03 | Benachrichtigungen | `@capacitor/local-notifications` | Todesmeldung bei 0 HP |
| DI-04 | Kamera | `@capacitor/camera` | Charakterporträt (optional, nicht umgesetzt) |

## 3. MoSCoW

### Must have

- Party erstellen und über Invite-Code beitreten.
- Charakter-CRUD; die Party-Leitung darf jeden Charakter der Gruppe löschen.
- HP: aktuell, maximal, temporär; Schnellbuttons ±1/±5 und Heilen.
- Inventar-CRUD mit eigenen Gegenständen (Name, Kategorie, Menge, Beschreibung).
- Live-Abgleich über Supabase Realtime mit Polling-Fallback.
- Offline lesen/schreiben, Änderungen lokal vormerken und syncen.
- Online-/Offline-Anzeige.
- Vier Tabs: Gruppe, Charakter, Inventar, Würfel.
- Wischen zwischen den Tabs; Tab-Bar/Dots bleiben synchron.
- Einstellungen als Bottom-Sheet (Party, Dark Mode, Sync).
- Manueller Dark Mode und Light Mode.
- Theming: App-Name, Icon, Splashscreen.

### Should have

- Würfelroller mit Modifikator und Historie.
- Lokale Benachrichtigung, wenn ein Charakter der Party auf 0 HP fällt.
- Sync-Status / Zeitpunkt der letzten Synchronisierung.
- Charakterporträt per Kamera (optional, nicht umgesetzt).
- Oberfläche auf Deutsch/Englisch umschaltbar.

### Could have

- Zustände / Statuseffekte.
- Session-Notizen und Ereignis-Log.
- Mehrere Kampagnen pro Benutzer.
- Zusätzliche Icon-Packs aus Supabase Storage, on demand geladen und auf dem
  Gerät gecacht (umgesetzt als M8).

### Won't have (diese Iteration)

- DM-Werkzeuge (Encounter, Monster, Initiative).
- Vollständige Regel-Engine.
- Chat- oder Sprachfunktion.
- Passwort-/OAuth-Login.
- Komplexes Offline-Konflikt-Merge.

## 4. User Stories

### US-01 · Gruppenübersicht

*Als Spieler möchte ich alle Charaktere meiner Gruppe mit ihren aktuellen HP
sehen, damit ich sofort erkenne, wer Unterstützung braucht.*

**Akzeptanz:** Die Gruppenansicht listet alle Charaktere der Party mit HP-Balken
und aktualisiert sich live (oder per Polling).

### US-02 · HP schnell anpassen

*Als Spieler möchte ich meine HP mit wenigen Taps erhöhen oder senken, damit ich
im Kampf keine Zeit verliere.*

**Akzeptanz:** Buttons ±1/±5 und Heilen; Wert bleibt zwischen 0 und Maximum;
temporäre HP werden separat geführt.

### US-03 · Charakter verwalten

*Als Spieler möchte ich meinen Charakter mit Name, Klasse, Stufe und HP anlegen
und bearbeiten, damit mein Bogen digital und aktuell ist.*

**Akzeptanz:** Anlegen, Bearbeiten, Löschen; Pflichtfelder validiert.

### US-04 · Inventar offline führen

*Als Spieler möchte ich Gegenstände auch ohne Internet hinzufügen und ändern,
damit ich überall weiterspielen kann.*

**Akzeptanz:** Änderungen werden lokal gespeichert und bei Verbindung synchronisiert.

### US-05 · Gruppe beitreten

*Als Spieler möchte ich über einen Invite-Code einer bestehenden Gruppe beitreten,
damit wir denselben Spielstand teilen.*

**Akzeptanz:** Gültiger Code fügt mich der Party hinzu; ungültiger Code zeigt eine
Fehlermeldung.

### US-06 · Würfeln

*Als Spieler möchte ich Würfel mit Modifikator rollen und das Resultat in der
Historie sehen, damit Würfe nachvollziehbar bleiben.*

**Akzeptanz:** Ausdrücke wie `1d20+3` werden berechnet, angezeigt und gespeichert.
`1d20 adv`/`2d20kh1` rollt zwei d20 und behält den höheren Wert; `1d20 dis`/
`2d20kl1` behält den niedrigeren.

### US-07 · Benachrichtigung

*Als Spieler möchte ich benachrichtigt werden, wenn ein Charakter meiner Party auf
0 HP fällt, damit wir im Spiel reagieren können.*

**Akzeptanz:** Lokale Notification, wenn ein Party-Charakter von über 0 auf 0 HP
fällt; genau eine Meldung pro Tod.

### US-08 · Darstellung

*Als Nutzer möchte ich zwischen hellem und dunklem Erscheinungsbild wechseln,
damit die App bei jeder Lichtsituation angenehm lesbar ist.*

**Akzeptanz:** Manueller Toggle; Einstellung bleibt nach Neustart erhalten.

### US-09 · Eigene Gegenstände

*Als Spieler möchte ich Gegenstände mit Name, Kategorie, Menge und Beschreibung
selbst anlegen, damit ich improvisierte Loot-Items sofort erfassen kann.*

**Akzeptanz:** „+“ im Inventar öffnet ein Formular; der neue Eintrag erscheint als
Slot, wird ausgewählt und im Detailpanel angezeigt.

### US-10 · Charaktere als Leitung löschen

*Als Party-Leitung möchte ich Charaktere von Mitgliedern löschen können, damit
verwaiste oder nicht mehr gebrauchte Charaktere nicht in der Gruppe bleiben.*

**Akzeptanz:** Der Owner sieht in der Charakter-Detailansicht die Löschen-Aktion
für jeden Charakter der Party und kann ihn inklusive Inventar entfernen.
Verlässt ein Mitglied die Gruppe, bleiben seine Charaktere erhalten und können
von der Leitung gelöscht werden.

### US-11 · Zusätzliche Icon-Packs

*Als Spieler möchte ich weitere Icons aus der App nachladen können, ohne eine
neue App-Version zu installieren, damit ich mein Inventar vielfältiger gestalten
kann.*

**Akzeptanz:** „Weitere Icons ansehen“ lädt die Remote-Packs aus Supabase
Storage, zeigt sie nach Pack und Gruppe filterbar an und cached die Bilder auf
dem Gerät. Bereits geladene Icons bleiben offline verfügbar; nicht geladene
Icons sind offline ausgegraut.

## 5. Non-Functional Requirements

| ID | Bereich | Anforderung |
|---|---|---|
| NFR-01 | Offline | Gecachte Party-Daten lesbar; Schreiboperationen werden persistiert und nach Reconnect gesynct |
| NFR-02 | Performance | Lokale Aktionen (HP, Inventar) ohne spürbare Verzögerung; kein blockierendes Warten auf Netz |
| NFR-03 | Sicherheit | RLS: Zugriff nur auf Daten der eigenen Party; keine Service-Role-Keys im Client |
| NFR-04 | Datenschutz | Nur notwendige Daten; keine echten personenbezogenen Daten nötig |
| NFR-05 | Bedienbarkeit | Touch-Ziele ≥ 44 px; klare Labels; Dark und Light lesbar |
| NFR-06 | Robustheit | Sync-Queue übersteht App-Neustart; Fehler werden sichtbar gemeldet |
| NFR-07 | Kompatibilität | Aktuelle mobilen Browser als PWA; Android-Gerät/Emulator |
| NFR-08 | Wartbarkeit | Typisierter Code, Feature-Ordner, keine stillen Fehler |

## 6. Abgrenzung

TableTrack ist **kein** vollständiges Regelwerk und **kein** DM-Werkzeug. Es
konzentriert sich auf den gemeinsamen Spielzustand (HP, Inventar, Würfe) und die
Zuverlässigkeit im Offline-Betrieb.

## 7. Traceability

| Modul-Anforderung | Umsetzung |
|---|---|
| Mindestens 4 Ansichten | Gruppe, Charakter, Inventar, Würfel + Einstellungen-Sheet |
| Supabase-CRUD | `characters`, `inventory_items`, `parties`, `dice_rolls`, Icon-Store |
| Mindestens 3 Geräteschnittstellen | Network, Preferences, Filesystem, Notifications; Status Bar als weitere |
| Theming | Design-Tokens, Icon, Splash, PWA-Manifest |
| Manueller Dark Mode | Toggle in Einstellungen, persistiert |
| 5+ User Stories | US-01 bis US-11 |
| Storyboard | [`04-screens-and-navigation.md`](04-screens-and-navigation.md), echte Screenshots + `../../Storyboard.html` |
| Datenmodell | [`03-data-model.md`](03-data-model.md), [`03a-erm.md`](03a-erm.md) |
| KI-Deklaration | [`06-submission.md`](06-submission.md#8-ki-deklaration) |
