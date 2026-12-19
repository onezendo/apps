# FORM, Definitive Edition

A complete training app: plan routines, train with them, and see what changed. It runs in the browser, installs to the Home Screen, works offline and keeps the log on the device.

This folder is a separate project on the `form-definitive` branch. The existing app (Build 239, repository root) is unchanged, and nothing here is published until someone approves it. See [docs/RELEASE.md](docs/RELEASE.md).

## Run it

Node 22 or newer.

```sh
npm ci
npm run dev            # development
npm run build          # type check and production build in dist/
npm run preview        # serve dist/
npm run build:preview  # the two embedded previews: the app, and the app in a drawing of the Duo
```

## Check it

```sh
npm test               # engine, data, schedule, analytics and layout rules
npm run verify:assets  # decodes every exercise picture, rewrites docs/ASSETS.md
npx playwright install chromium webkit
npm run test:e2e       # journeys, ten Duo layouts, offline, recovery, accessibility
```

The same checks run on every push to `form/` (`.github/workflows/form-definitive.yml`).

## Where things are

| Path | Holds |
|---|---|
| `src/data` | Storage, preferences, backup, Hevy import, the log that ships with FORM |
| `src/domain` | Rules without a screen: workout engine, schedule, records, analytics, exercise library |
| `src/platform` | Duo hardware reference, layout decisions, sound, wake lock, offline |
| `src/ui` | Shared pieces: panes, dock, strokes, figures, sheets, controls |
| `src/screens` | One file per area of the app |
| `src/styles` | Tokens first, then surfaces, shell, components, screens |
| `public` | Pictures, muscle drawings, app icons |
| `assets` | Where each picture came from, and which were withheld and why |
| `tests` | `unit` (Vitest) and `e2e` (Playwright) |

## Documents

- [AUDIT](docs/AUDIT.md): what the existing app had, and what was kept, improved or rebuilt
- [DESIGN](docs/DESIGN.md): identity, tokens, Duo layouts, components, motion
- [ARCHITECTURE](docs/ARCHITECTURE.md): data flow, storage, compatibility
- [ASSETS](docs/ASSETS.md): picture verification report (generated)
- [TESTING](docs/TESTING.md): what is tested, results, what still needs a device
- [RELEASE](docs/RELEASE.md): how to promote it, and how to go back
