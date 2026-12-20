# Releasing it

Published beside the live app in `/apps/next/` on 19 December 2026 (Option A). The live app itself is still Build 239.

## Before

1. Try it on the Duo in all five orientations, full screen and in Safari. The checklist is in [TESTING](TESTING.md).
2. Save a backup in the live app (Profile, Data & backup).
3. Decide on the points in [DESIGN](DESIGN.md), "Decisions to confirm", and on ExerciseDB if FORM becomes commercial ([ASSETS](ASSETS.md)).

## Option A: beside the live app

Build, and publish `dist/` in a folder of the same site, for example `/apps/next/`. Both apps share the same storage there, so your real log appears in both. This is the gentlest way to start using it. They share it within one browser: an app installed on the Home Screen of an iPhone has its own storage, separate from Safari. The two keep separate offline copies (`tests/e2e/migration.spec.ts`).

## Option B: replace the live app

1. On a new branch from `main`, replace the root app files with the contents of `dist/`. Keep the old files in history, not in the folder.
2. Merge. GitHub Pages publishes `main`.
3. Installed copies of Build 239 check `version.json`, see build 1000 and reload into the new app. The log, preferences and theme carry over because the keys are the same.

Update the root `DESIGN.md`, `ARCHITECTURE.md`, `README.md` and `CHANGELOG.md` in the same change. The existing "FORM quality" workflow tests the old files and should be replaced by `form-definitive.yml`.

## Going back

Revert the merge. Installed copies notice the old service worker, offer to switch, and open Build 239 with the same log, including what was recorded here. Build 239 ignores the added fields. Two things it doesn't show are days set in the new week planner and pictures for `repdb_…` exercises.

Both directions are tested with the real Build 239 files, starting in the middle of a workout (`tests/e2e/migration.spec.ts`).

## Next release

Raise `build` in `package.json`. The version file, the About screen and the service worker follow from it.
