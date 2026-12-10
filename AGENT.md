# AGENT.md — TableTrack

> Instructions for AI coding agents working in this repository.
>
> **Status: M7 implemented — submission ready.**
> Documentation, AI declaration, screenshots and a 5-minute presentation are in
> `docs/`. M0–M6 are complete; camera/portraits remain optional and unimplemented.

## 1. What this project is

TableTrack is a mobile **character and party tracker for pen-and-paper sessions**:
HP, inventory and party state, shared live and usable offline, plus a dice roller.
It is the ÜK 335 project of **Maximilian Kenner** (single-person work).

The module requires an Ionic/Angular hybrid app that runs as a PWA and an Android
APK, uses Supabase CRUD, at least three device interfaces, custom theming and a
manual dark mode.

## 2. Read these first

| Document | Purpose |
|---|---|
| [`docs/01-product-brief.md`](docs/01-product-brief.md) | Problem, users, scope, success criteria |
| [`docs/02-requirements.md`](docs/02-requirements.md) | Must/Should/Could/Won't, user stories, NFRs |
| [`docs/03-data-model.md`](docs/03-data-model.md) | Supabase tables, RLS, offline/sync model |
| [`docs/03a-erm.md`](docs/03a-erm.md) | ERM diagram, entities, cardinalities, integrity rules |
| [`docs/04-screens-and-navigation.md`](docs/04-screens-and-navigation.md) | Tabs, swipe flow, screens, design tokens |
| [`docs/05-plan.md`](docs/05-plan.md) | Milestones, risks, test plan, decisions |

The original proposal and visual source live one level up:

- `../Projektarbeit.md` — full project proposal
- `../Storyboard.md` — storyboard notes
- `../Storyboard.html` — interactive mockups (open in a browser)

If these conflict with `docs/`, the working docs in this repo win for
implementation; update them when a decision changes.

## 3. Current milestone

**M7 — documentation & presentation is implemented.** All milestones M0–M6 are
done and tested on a real Android device. The final report is
`docs/06-submission.md`, the deck is `docs/presentation.html`, and the speaker
notes are `docs/07-presentation.md`. Remaining external items: invite the
lecturer to the Supabase project and submit the ZIP. The camera portrait remains
optional/open.

## 4. Scope guardrails

**In scope**

- Party create/join via invite code.
- Character CRUD (name, class, level, HP, stats, notes).
- Party owner may delete any character in the party.
- Inventory CRUD with **custom items** (name, category, quantity, description).
- Icon picker: 106 bundled icons plus 17 curated remote packs (1,264 icons) from Supabase Storage, loaded per pack and cached on device.
- HP quick controls and death notification.
- Dice roller with expression and history.
- Live party state via Supabase Realtime, with polling fallback.
- Offline-first: local read/write, queued writes, sync on reconnect.
- 4 tabs: **Gruppe, Charakter, Inventar, Würfel**; settings via gear/bottom sheet.
- Swipe navigation between the four tab pages, tab bar stays in sync.
- Theming: app name, icon, splash; near-black + gold; serif display type.
- Manual dark/light mode.

**Out of scope — do not add unless the user explicitly changes scope**

- DM tools: encounters, monsters, initiative tracker.
- Full rules engine, automatic hit/damage/spell calculation.
- Chat, voice, multiplayer beyond shared party data.
- Password/OAuth login (anonymous or simulated login is enough).
- Complex offline conflict merging (last-write-wins is the agreed strategy).
- A fifth "settings" tab (settings is a gear/sheet).

## 5. Target stack

- **Ionic 9** + **Angular 22**, standalone components, signals.
- **Capacitor** plugins: Network, Preferences, Local Notifications, Camera.
- **Supabase**: Postgres, anonymous auth, Realtime, Row Level Security.
- **Git**; deliver PWA and Android APK.
- Do not add state-management or UI libraries unless the user approves.

## 6. Target architecture

```
src/app/
  core/
    supabase/        # client, auth, typed queries
    network/         # online/offline signal
    sync/            # offline queue, flush, sync status
  shared/            # reusable UI, pipes, models
  features/
    party/
    character/
    inventory/
    dice/
    settings/
  tabs/              # tab shell + swipe pager
```

- Use **signals** for local/UI state; keep Supabase calls in services.
- Keep feature logic in its feature folder; no giant shared service.
- Offline: cache party data in Preferences; queue mutations with timestamps;
  flush on reconnect; last-write-wins via `updated_at`.
- Realtime: subscribe to `characters`, `inventory_items`, `dice_rolls`; fall back
  to polling when Realtime is unavailable.
- RLS is the security boundary. Never rely on client-side filtering alone.
- Theme via CSS variables on `:root` / `[data-theme]`; persist the choice in
  Preferences.

## 7. Commands

```bash
# app
npm install
npm start

# production web build
npm run build

# PWA smoke test (manifest, service worker, offline shell)
npm run test:pwa

# regenerate app icon, favicon and Android splash screens
npm run assets:generate

# rebuild the submission PDFs from Markdown/HTML
npm run docs:pdf

# Android (debug APK)
npx cap sync android
npx cap open android
# or from android/: ./gradlew assembleDebug
```

The repository path contains `ÜK335`, so `android/gradle.properties` sets
`android.overridePathCheck=true`; without it AGP refuses to build on Windows.

The project is pinned to **Angular 22** and **Ionic 9**; keep those majors when
adding dependencies.

## 8. Conventions

- TypeScript strict; avoid `any`; type Supabase rows.
- Standalone components; `inject()`; signals over manual subscriptions.
- Feature-first folders; small, focused services.
- Every screen must handle **loading, empty, offline and error** states.
- All UI text goes through `I18nService`; keep the `de` and `en` dictionaries
  in `core/i18n/translations.ts` in sync (TypeScript enforces the keys).
- Touch targets at least 44×44 px; readable contrast in both themes.
- Commit messages: Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`).
- Update `docs/05-plan.md` (decisions) whenever a decision changes.
- Keep changes small and explain what was verified.

## 9. Secrets

- Never commit real Supabase secrets or the `service_role` key.
- Commit `src/environments/environment.example.ts` with placeholders.
- Keep the real `src/environments/environment.ts` local (gitignored); the README
  explains the copy step.
- The final submission must document the required URL/anon key (module
  requirement: "Sensitive Informationen").
- Never put secrets in `AGENT.md`, docs, screenshots or commit messages.

## 10. Workflow

1. Read this file and the relevant `docs/` file.
2. Check the current milestone in `docs/05-plan.md`.
3. Implement only that milestone's tasks.
4. Test in the browser; test Android/emulator when the plugin requires it.
5. Update the plan and docs if behaviour or scope changed.
6. Report: files changed, commands run, test results, open questions.

**Ask before** adding a dependency, changing the scope, deleting planning docs,
or editing generated `android/` files by hand.

## 11. Definition of done (per task)

- Acceptance criteria in `docs/02-requirements.md` are met.
- Works in the browser and, where relevant, in the Android emulator.
- No secrets committed; no new scope.
- `npm run lint`, `npm test` and `npm run build` pass once they exist.
- Docs updated; manual test note added to `docs/05-plan.md` if relevant.

## 12. Open questions

- Login: Supabase anonymous auth or simulated login?
- Submission date and final ZIP name.
- Teacher's Supabase access (invite as Developer).
- Final app icon/splash assets.
