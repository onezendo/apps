# Testing

## Results

Last full run: GitHub Actions, workflow "FORM Definitive Edition", on this branch. Every push runs all of it again.

| Suite | What it covers | Result |
|---|---|---|
| Unit, 56 tests | Workout engine, storage, schedule, records, imports, layout rules | Pass |
| Browser, Chromium | 63 journeys and checks against the production build | Pass |
| Browser, WebKit | The same, without the three that need a service worker | Pass |
| Pictures | 1,229 pictures decoded and traced to their source ([ASSETS](ASSETS.md)) | Pass |
| Existing app | Its own "FORM quality" workflow, on this branch | Pass, unchanged |

Nothing has been tested on a physical Duo. See the checklist below.

## What the tests prove

**Same engine, same data.** Eight random sequences of 160 actions run through Build 239's engine and this one, and the stored data must match after every step. Summaries, weekly totals, strength trends, the calendar and muscle groups must match Build 239 for the real log. Backups are read in both directions.

**Moving from Build 239 and back.** The real Build 239 runs with its own service worker, with a workout in progress. This edition is published at the same address. The old app switches by itself; the workout, log, theme and preferences are there. Then Build 239 is put back and opens what was recorded here.

**Complete journeys.** Start, change values, complete, rest, pause, add an exercise, finish, see it in history, in FP, FL1, UP and UL Safari. An empty workout saved as a routine. Timed sets, holds in seconds and cardio in minutes, set types, moving, replacing and removing. Building, editing, planning, duplicating, archiving and deleting routines, with Undo. Correcting and deleting workouts. Library search, filters, pictures, adding to a routine. Units, themes, rest, names. Backup, restore, Hevy import twice, switching logs.

**The real log, all of it.** Each of the seven routines is trained from the first set to the last with one button, and every stored set must hold reps or a time. At every set the picture is whole and the set in focus is in view. All 7 routines, their editors, all 35 workouts and all 41 exercises are opened and read for missing numbers. This is what found the timed sets in Thursday Pull.

**Interruption.** Reload, five rotations and a closed app in the middle of a workout. A workout found the next day. Two windows on the same workout. A damaged log. A full device.

**Ten Duo configurations.** On 11 screens and through a running workout with its menus and sheets, in every orientation, full screen and Safari:

- the profile is recognised and placed as FORM Lab calibrated it
- nothing readable or touchable lies under a measured camera
- no fixed control is cut by the display's round corners
- nothing sits on the fold in UP
- nothing scrolls sideways, leaves the screen or has its text cut

The same runs for a 390 and a 320 point iPhone, an iPhone on its side and a desktop window.

**Offline.** With the network off: reload, a whole workout, pictures for the routines, the library and instructions. A new release that waits for the person during a workout. A failed library download that can be retried. A missing picture.

**Accessibility.** axe, WCAG 2.2 A and AA, on 15 screens plus the running workout, a menu, a sheet and the summary, in three themes, folded and unfolded: no violations. The main journey with a keyboard only. Touch targets in four sizes.

## Speed

Processor slowed four times. First paint 0.6 s. Changing screens 40 to 400 ms with 600 workouts in the log. Completing a set 100 ms with 35 workouts, 250 ms with 600.

## Still needs a real Duo

| Check | Why a browser on a computer can't show it |
|---|---|
| The angle reported in FL1 and FL2, full screen and Safari | It decides which camera corner is kept clear |
| Safe areas the system reports in full screen | Never measured, so never assumed. They are added to the calibrated margins. |
| Half-open postures | Needs a browser that reports two segments |
| Rest alert with the silent switch and with music playing | Sound rules differ by device. iPhones don't let web apps vibrate. |
| Keeping the screen on | Supported by Safari, but the system may refuse it, for example on low battery |
| Install to the Home Screen, then update and go offline | Playwright's WebKit has no service worker |
| VoiceOver, and the largest text sizes | axe finds missing names, not awkward ones |
| Scrolling and glass with the real processor | |
