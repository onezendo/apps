# Design standard

Builds on FORM Lab's `DESIGN.md` in the repository root, which stays the authority for hardware, calibrated placement, palette and type. This file says how the Definitive Edition applies it and what it adds.

## Identity: one stroke, one set

FORM has always put a single vertical stroke beside its title. Here that stroke means something: **one stroke is one set.**

- A routine is a row of strokes, grouped by exercise. Warm-ups are short and grey. A working set's height is its share of that exercise's hardest set.
- A running workout is the same row. Done strokes take the live colour, the current one is ink, the rest wait in the line colour.
- A saved workout is the row it became. The strokes draw themselves once, in order, when it is saved.
- Weeks, days, muscle groups and trends use the same mark. The app icon is one warm-up and three working sets, the last in progress.

Amounts stand on zero. Where zero is far away, as with estimated strength, short strokes of one length sit at their value, because a cut-off bar would exaggerate.

## Colour

Ink on a pale canvas, or the reverse. Blue is for actions and for what is happening now. Green marks a gain. Amber asks for attention. Red is only for destroying something or an error. A falling number is stated in grey, not scolded in red. Obsidian is black and white and keeps colour for meaning only: a gain, a warning, and one lime accent in the running workout.

Tokens live in `src/styles/tokens.css`, and components use only those names. The Lab's values are used as they are, with four exceptions in Light, all for contrast: success text is `#217d37` (was `#248a3d`, 4.4:1), and the chart colours for consistency, records and time are darker so a stroke reaches 3:1 on white.

## Type

Apple's system face, tabular figures wherever numbers change. The Lab's roles are kept. One is added: **label**, 500 16/22, for names in lists, so long exercise names fit a 292-point column.

## Shape

Cards 24, buttons 16, continuous corners with curve extent 1.25 × radius and control ratio .38, one-point edge. Drawn with CSS `shape()`, so corners are exact at every size without measuring in script. Browsers without it get ordinary rounded corners. Nothing is clipped, so focus rings always show.

## Duo

Placement comes from `src/platform/layout.ts`. Styles only read the result.

| | Full screen: margin / top | Safari: margin / top | Navigation |
|---|---|---|---|
| FP 466 × 678 | 16 / 8 | 16 / 5 | Rail / bottom |
| FL1 678 × 466 | 8 / 76 | 8 / 26 | Rail |
| FL2 678 × 466 | 8 / 8 | 8 / 5 | Rail |
| UP 669 × 951 | 8 / 8 | 8 / 5 | Bottom |
| UL 951 × 669 | 8 / 8 | 8 / 5 | Bottom |

- **Columns.** One below 560 points of content width, two from there, and from 860 a list beside a wider detail. The gap is 12 points and its centre is the fold in UP, so no control or text sits on it.
- **Camera.** The navigation keeps ordinary screens clear. The running workout has no navigation, so its header ends before the camera in FP, starts after it in FL1 on the camera's own centre line, and its main button ends before it in FL2. Menus move out of the way.
- **Short and wide (FL1, FL2).** Height is scarce: Today's plan becomes a banner with the picture at the side, and the countdown stays in one line. In Safari, where there is one column, the values and the button share a row. With room to spare (UP, UL), the countdown becomes the largest thing on the screen.
- **Round corners.** Fixed controls fit inside the display's corners as drawn in the Lab's hardware files. In FL2 the running-workout bar moves in 12 points for that.
- **Half open.** When the browser reports two real segments, the gap between columns grows to clear the hinge. Posture is never guessed from the screen size.
- **Not measured, so not used:** camera position in UP and UL, safe areas in full screen, fold width. System safe areas are added wherever the device reports them.
- **Any other screen** gets a plain responsive layout from 320 points up.

## Pieces

| Piece | Rule |
|---|---|
| Pane | The frame of every screen. Tabs carry the stroke; other screens carry a round Back. The bar turns to glass when content moves under it. |
| Dock | Four destinations. The lens follows the finger and commits on release. |
| Live bar | A running workout is one tap away from anywhere. |
| Figure | Start and end position alternate every 1.3 seconds, with a stop button. Still when the system asks for less motion. |
| Running workout, one column | The picture is large until the first set is done. Then it moves beside the name, which stays in place while the sets scroll. It is never cut in half. Exercises without a picture start that way. |
| Sheet, menu, confirm | Native `<dialog>`: focus, Escape and blocking belong to the browser. |
| Message | One at a time. Anything that removes something offers Undo for eight seconds. |

Icons are official Lucide artwork, generated from the pinned package. Never drawn or edited by hand.

## Words

Sentence case. Say what happens: "Save a backup", not "Export data". Buttons and their messages use the same verb. Errors say what went wrong, what was not lost and what to do next.

## Motion

120, 240 and 320 ms. Going deeper arrives from the right, going back from the left, tabs rise slightly. Strokes grow, the lens slides, the countdown line shrinks. Nothing moves only for decoration, and "Reduce motion" removes all of it.

## Accessibility

WCAG 2.2 AA in all three themes, checked by axe on every screen. Controls are 44 points high. Days and weeks in a strip are at least 24 points wide, and fewer are shown where a column is narrow. Strips also work with arrow keys. Everything works from a keyboard, and increased contrast and reduced transparency are honoured.

## Decisions to confirm

1. **Pinch zoom is on.** Build 125 locked it provisionally. WCAG needs it. To lock it again, add `maximum-scale=1, user-scalable=no` to the viewport tag in `index.html`.
2. **Four tabs instead of three.** Today is now separate from Progress. The capsule keeps its calibrated 240 × 58 points.
3. **Bottom navigation keeps 8 points** from the edge in FP Safari and UP when the device reports no safe area. Where it reports one, the placement is the calibrated one.
