# 04 · Screens & Navigation

**Status:** Umgesetzt (M0–M6)
**Visuelle Quelle:** echte Screenshots in [`assets/screens/`](assets/screens/),
[`../../Storyboard.html`](../../Storyboard.html) (interaktiv),
[`../../Storyboard-Mockup.jpg`](../../Storyboard-Mockup.jpg)

## 1. Navigationsmodell

```
Tab-Bar / Swipe-Pager
├── 0  Gruppe
├── 1  Charakter
├── 2  Inventar
└── 3  Würfel

Zahnrad im Header
└── Einstellungen (Bottom-Sheet, kein eigener Tab)
```

- Die vier Tabs werden über die Ionic-Tabs und eine eigene Swipe-Directive
  gewechselt. Wischen und Tab-Tap führen zum gleichen Ziel.
- Nur der Seiteninhalt erhält eine kurze Einblend-Animation; die Tab-Bar bleibt
  fest stehen.
- Tab-Bar und aktive Seite bleiben synchron.
- Die Einstellungen öffnen sich als Sheet über dem aktuellen Screen; sie sind
  kein fünfter Tab.
- Beim Wechsel werden keine ungespeicherten Formulare still verworfen.

## 2. Screens

### 2.1 Gruppe

- App-Header mit Wortmarke, Verbindungsstatus und Zahnrad.
- Party-Code (`DRAGON-42`) und Mitglieder-/Online-Zähler.
- Liste aller Charaktere: Porträt-Initial, Name, Klasse/RK, Stufe, HP-Balken,
  HP-Zahl, „du“-Markierung.
- Session-Karte (letzte Session / Zeitpunkt).
- Tap auf einen Charakter öffnet die Detailansicht (fremde Charaktere read-only).
- Leerzustand: „Noch keine Charaktere – lade deine Gruppe ein.“

### 2.2 Charakter

- Oktogonales Porträt mit Kamera-Badge.
- Name, Klasse, Stufe; Stat-Kacheln RK / Init / Temp.
- HP-Panel: grosse Serif-Zahl, HP-Balken, ±5/±1/Heilen.
- Zustand und temporäre HP.
- Links: Inventar (mit Anzahl) und Notizen.
- Bearbeiten-Modus für Name, Klasse, Stufe, HP, RK, Notizen.
- Die Party-Leitung kann jeden Charakter der Gruppe löschen.
- HP-Grenzen: 0 … Maximum; Heilen setzt nicht über das Maximum.

### 2.3 Inventar

- Filter: Alle / Waffen / Tränke / Ausrüstung.
- 4-spaltiges Slot-Grid mit Gold-Rahmen; ausgewählter Slot hervorgehoben.
- Detailpanel: Icon, Name, Kategorie/Stats, Menge, Beschreibung, Aktionen.
- **„+“ im Header** oder die freie Slot-Zelle öffnet das „Gegenstand“-Sheet.
- Sheet-Felder: **Name, Kategorie, Icon (optional), Menge, Beschreibung**.
- Kategorie → Icon:
  - Waffe → Schwert
  - Rüstung → Schild
  - Trank → Phiole
  - Ausrüstung → Seil
  - Verbrauch → Brot
  - Sonstiges → Tasche
- Nach dem Speichern: neuer Slot wird eingefügt, ausgewählt und im Detailpanel
  angezeigt.
- Bestehende Slots sind antippbar und aktualisieren das Detailpanel.
- Leerzustand: „Noch keine Gegenstände – füge deinen ersten Loot hinzu.“

### 2.4 Würfel

- Schnellwürfel: d4, d6, d8, d10, d12, d20, d100, Adv.
- Eigener Ausdruck (`1d20 + 3`), Validierung und Roll-Button.
- Vorteil/Nachteil als `1d20 adv` / `1d20 dis` oder `2d20kh1` / `2d20kl1`.
- Grosses Ergebnis + Detail (z. B. `d20 14 + 3`).
- Verlauf mit Ergebnis, Ausdruck und Zeit.
- Ungültiger Ausdruck zeigt eine verständliche Fehlermeldung, keinen Crash.

### 2.5 Einstellungen (Sheet)

- Party-Karte mit Name und Invite-Code (kopierbar).
- „Gruppe erstellen“ / „Gruppe beitreten“.
- Dark-/Light-Mode-Toggle (persistiert).
- Sprachumschaltung Deutsch/Englisch (persistiert).
- Benachrichtigungen: Todesmeldung ein/aus + Test-Benachrichtigung.
- Sync-Status und „Jetzt synchronisieren“.
- „Party verlassen“ mit Bestätigung. Eigene Charaktere bleiben in der Gruppe und
  können von der Leitung gelöscht werden; beim Owner geht die Leitung über.
- App-Version.

## 3. Add-Item-Flow

1. Inventar öffnen.
2. „+“ im Header oder freie Slot-Zelle antippen.
3. Sheet „Gegenstand“ ausfüllen:
   - Name (Pflicht)
   - Kategorie (Select)
   - Icon (optional; Kategorie-Default oder eigener Icon-Picker)
   - Menge (≥ 1)
   - Beschreibung (optional)
4. „Hinzufügen“.
5. Neuer Slot erscheint, wird ausgewählt, Detailpanel zeigt den Eintrag.
6. Bei Offline: Eintrag landet in Cache + Queue; Sync bei Reconnect.

## 4. Zustände

Jeder Screen braucht:

- **Loading:** Skeleton/Spinner, aber lokale Daten zuerst anzeigen.
- **Empty:** klare Handlungsaufforderung.
- **Offline:** Banner/Status, Aktionen bleiben möglich.
- **Error:** verständliche Meldung + Retry, keine stillen Fehler.
- **Conflict:** Last-Write-Wins; kurze Info, welcher Stand gewonnen hat.

### 4.1 Echte Screenshots (App-Stand)

![Gruppenansicht](assets/screens/party.png)

![Charakteransicht](assets/screens/character.png)

![Inventar](assets/screens/inventory.png)

![Würfel](assets/screens/dice.png)

![Einstellungen](assets/screens/settings.png)

![Light Mode](assets/screens/party-light.png)

### 4.2 Benachrichtigungen und PWA

- Todesmeldung bei 0 HP (lokal, pro Tod genau einmal); Berechtigung wird erst
  bei Bedarf angefragt.
- PWA: Manifest, Icons und Service Worker; App-Shell startet offline.
- Android: eigener Splashscreen und Monogramm-Icon.

## 5. Design-Tokens

### Dark (Default)

| Token | Wert |
|---|---|
| Background | `#0a0c0f` |
| Surface | `#111419` |
| Surface 2 | `#181c22` |
| Ink | `#e9e4d8` |
| Muted | `#8b877b` |
| Line | `#262a31` |
| Gold | `#c9a24a` |
| Gold bright | `#e6c87a` |
| HP | `#b0453b` |
| Good | `#6fae83` |

### Light

| Token | Wert |
|---|---|
| Background | `#f2f0ea` |
| Surface | `#fbfaf6` |
| Surface 2 | `#ece8df` |
| Ink | `#211d16` |
| Muted | `#6f685b` |
| Line | `#ddd6c8` |
| Gold | `#96701f` |
| HP | `#a8413a` |
| Good | `#2f7d57` |

### Typografie

- **UI (alles):** Inter, lokal gebündelt (variable, 400–700).
- **Display (Titel, Wortmarke, grosse Zahlen):** Lora, lokal gebündelt
  (variable, 400–700).
- Maximal diese **zwei** Familien; keine System-Font-Stacks in der App.
- Labels: 8–9 pt, uppercase, letter-spacing.
- Grosse Zahlen: tabular-nums.
- Assets und Lizenzen: `src/assets/fonts/` (SIL OFL 1.1).

### Branding

- App-Name: **TableTrack**.
- Icon: goldenes „T“-Monogramm im doppelten Diamond auf `#0a0c0f`.
- Splash: `docs/assets/splash-concept.svg` (goldenes TTRPG-Linienmuster) als
  Hintergrund, darüber Monogramm und Wortmarke. Web und Android zeigen ihn als
  Start-Overlay; Android 12+ blendet davor den System-Splash mit Monogramm ein.
- Master: `scripts/generate-brand-assets.mjs` erzeugt Android-Icons/Splashes,
  Favicon und PWA-Icons und synchronisiert die Splash-Assets nach
  `src/assets/branding/`.

### Form

- Gilded Frame: 1 px Gold-Rahmen + innere 1-px-Linie + 10-px-Eckwinkel.
- Diamond-Crest auf zentralen Panels.
- Radius: 2–3 px für Rahmen, 30 px für Telefon-Shell.
- Abstände: 4 / 8 / 12 / 16 px.
- HP-Balken: 7 px (Liste), 11 px (Detail), 1 px Innenabstand.

## 6. Accessibility & Touch

- Touch-Ziele mindestens 44 × 44 px.
- Kontrast in Dark und Light prüfen.
- Icons nie allein; immer Label oder `aria-label`.
- HP-Buttons gross genug für den Daumen.
- Keine horizontalen Scrollfallen; der Pager ist die einzige horizontale Geste.
- Reduced Motion respektieren.

## 7. Referenzen

- Interaktiv: [`../../Storyboard.html`](../../Storyboard.html)
- Screens: [`../../Storyboard-Mockup.jpg`](../../Storyboard-Mockup.jpg)
- Add-Item: [`../../Storyboard-Add-Item.jpg`](../../Storyboard-Add-Item.jpg)
- Requirements: [`02-requirements.md`](02-requirements.md)
