# Architecture

TypeScript, Preact, signals, Vite. Two runtime dependencies. About 66 KB of script compressed; the library index (14 KB) and instructions (133 KB) load when needed.

## Flow

```
screens ──► act() / commit() ──► transact() ──► device storage
   ▲                                                  │
   └────────────── signals (store.ts) ◄───────────────┘
```

1. A screen calls `act` (workout) or `commit` (anything else) with a pure function from `src/domain`.
2. `transact` takes the lock for that log, reads what is stored **now**, applies the change to a copy, checks the result is a valid dataset, and writes it in one step.
3. Only then does the signal change, so the screen never shows something that wasn't saved.

Records being edited are compared with what was opened. If another window changed them, the save is refused and nothing is lost.

## Storage

Same keys as every earlier build, so both apps can open the same log.

| Key | Holds |
|---|---|
| `form.training.mode.v1` | Which log is open |
| `form.demo.import.v1` | Standard log, once changed. Until then FORM reads the copy it ships with. |
| `form.hevy.import.v1` | Personal log |
| `form.preferences.v1` | Name, unit, rest, sound, chosen pictures. Unknown fields are kept. |
| `form.theme.v1` | Theme |
| `form.backup.previous.v1` | The log before the last import or restore |
| `form.draft.v1` (session) | Routine being edited |

A running workout is stored inside the log after every change, as `formSession`. Reload, rotation, a crash or a dead battery lose nothing that was completed, and at most the last third of a second of something still being dialled in.

**Added fields**, all optional and ignored by earlier builds: `schedule_days` and `archived` on routines, `measure` on an exercise whose sets don't yet show whether they are counted, timed or measured in metres, `paused_ms` on workouts, `last_set_at` on a running workout.

**Limits.** Browsers give one site a fixed amount of room. Safari's is the smallest, enough for roughly 700 workouts of this size, close to three years at five a week. The Training log screen shows how much is used. When it is full, FORM says so and keeps the last good state. Moving to IndexedDB would lift this, and needs a migration both apps agree on.

## When the log can't be read

FORM never overwrites it. The person can save the raw data, restore a backup (the damaged data is set aside) or open the other log.

## Exercise library

`exercise-map.json` links the 41 logged identifiers to pictures and muscle groups, each checked by eye. New exercises from the library are stored as `repdb_<id>`. Picking one that is already in the log reuses its existing identifier. Names are never used to guess a picture.

## Offline and updates

The build writes the service worker's file list, so a release is one complete set of files. It installs in the background; a message offers to switch. The release before it is kept, because an open page may still need its files. Exercise pictures are cached as they are seen, and the ones in someone's routines are fetched ahead.

## Security and privacy

No account, no analytics, no server. The content policy allows scripts and styles only from FORM itself, one picture host, and no form submissions. Imported files are checked before anything is replaced, and their text is only ever shown as text.

## Adding a screen

Add the name to `ui/router.ts`, write a component that returns a `Pane`, and add it in `app.tsx`. Read signals, change data only through `act` or `commit`, and use tokens for every colour and size.
