# Audit of Build 239

What the existing app does, read from its source, documents, tests and running screens, and what this edition did with it.

## Kept exactly

| What | Why |
|---|---|
| Storage keys, the dataset shape, backups (`form-backup` v1) | The log on people's devices opens as it is, in both apps. Backups restore in either direction. |
| Exercise identifiers | History stays in one piece. All 41 logged identifiers are unchanged. |
| The workout engine's rules | 8 random sequences of 160 actions run through the old and new engines and must end in the same data. |
| Duo reference geometry and the ten calibrated placements | FORM Lab's measurements are the authority. They are copied, not adjusted, and tested against the Lab's own modules. |
| Palette, four themes, Light as default, continuous corners, the stroke beside the title, Lucide 0.468.0 | Approved design standards. |
| The glass capsule: size, position, lens, touch tracking, commit on release | Calibrated on the device over many builds. |
| Weights stored in kilograms | Changing the unit never rewrites a record. |

## Improved

| Before | Now |
|---|---|
| 19 of 41 logged exercises had no picture; the others needed a connection | 30 have a verified picture in the app, 1 loads online, 10 say honestly that there isn't one |
| Rail labels cut to "P…", "W…" | Four full labels fit the same 58-point capsule |
| Cards faded out under the rail | Content ends where the calibrated column ends |
| Five exercises in Thursday Pull opened as timed ones, because Hevy writes 0 seconds for sets nobody timed | A time of zero counts as no time. They record reps, as they did in Hevy. |
| "Last time" could show the warm-up of the same exercise | Warm-ups are compared with warm-ups, working sets with working sets |
| An exercise added during a workout could only record reps | Holds are timed in seconds, steady cardio in minutes, and either can be changed |
| Routines tied to weekdays by name only | Explicit days, still read from the name until someone changes them |
| Duration included pauses | Pauses are left out, and the pause time is kept with the workout |
| Records only inside one workout's summary | Personal bests, a record timeline and per-exercise history |
| A forgotten workout ended whenever someone noticed | It can end when its last set did |
| `confirm()` boxes, no way back from a delete | In-app dialogs, and Undo for every delete, archive, import and restore |
| Pinch zoom disabled | Allowed again, for people who need it (see DESIGN, "Decisions to confirm") |

## Rebuilt

| What | Why |
|---|---|
| Every screen | One set of components and one layout system, instead of per-screen rules accumulated over 239 builds (a 582-line stylesheet, much of it overriding itself) |
| The running workout | One set in focus with large controls, instead of a dense table of inputs |
| Unfolded layouts | List beside detail, and the picture beside the controls, instead of a stretched phone layout |
| Offline | One complete, versioned release at a time; pictures for your routines are kept in advance |
| Updates | Installed in the background, switched by the person. Nothing reloads during a workout. |

## Integrations found

| Integration | State in Build 239 | Now |
|---|---|---|
| Hevy | The shipped log is a Hevy export. There was no way to bring in newer workouts. | CSV export and API-format JSON merge by identity. Adding a file twice changes nothing. |
| ExerciseDB | Pictures and instructions, online only, non-commercial free tier | Only for the one exercise no other source covers, and for identifiers saved by earlier builds |
| Between windows | Storage events | Kept, with a lock so two windows can't overwrite each other |
| Live Hevy account sync, Apple Health, Apple Watch | None | None. Hevy's API needs a paid key and a server; Health and Watch need a native app. |

## Found in the data

The log that ships with FORM holds one impossible weight: **Standing Calf Raise (Machine), 8,788 kg for 20 reps, 13 November 2026**. The Friday Legs routine carries the same number as the target of its third set. It adds about 175,000 kg to that week's volume. FORM points it out and links to the correction screen. It was not changed: only the person who lifted it knows the right number.

Many sets also carry a time and a distance of 0, which is how Hevy exports a set that was never timed. The zeros stay in the log as they are, but FORM no longer reads them as measurements.
