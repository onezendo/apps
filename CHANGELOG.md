# FORM Lab changelog
## Reset stage
Retired Build 08 runtime and obsolete tests. Previous changelog and source remain at 464abb0ff44695d39c834a46918160a439d6e26f. Preserved design authority, hardware assets and user storage. Static reset page only; diagnostic implementation and physical acceptance pending. Quality workflow temporarily checks reset integrity, not app behavior.

## Documentation cleanup
Clarified diagnostic versus future product scope and stage-specific testing. Retained hardware references, approved layout ownership, visual tokens, navigation, timer, zoom and diagnostics policies. No runtime changes.

## Diagnostic Build 01
Initial single-page diagnostic runtime, sample controls, deadline timer, anchored navigation, explicit profiles, raw posture reporting and observational overlay. Unknown viewport fallback is uncalibrated. No storage writes. Automated checks queued; physical zoom, camera, native and hinge calibration pending. Test coverage is initial, not full acceptance.

## Diagnostic Build 02
Approved arrangement-preserving hinge rule. UP horizontal content separation with provisional midpoint when compatible segment data is unavailable; explicit diagnostic posture simulation. UL remains stacked until a side-by-side arrangement is approved. Timer/navigation unchanged. Added unit and browser assertions; physical posture and spacing unverified.

## Diagnostic Build 03
Enabled arrangement-preserving posture adjustment in all five current stacked profiles, both viewport environments. Unknown profiles remain uncalibrated. Added all-profile posture assertions. Provisional midpoint and minimum 12 CSS px additional spacing are diagnostic design choices, not measured hinge geometry. Future side-by-side layouts are specified but not implemented. Physical validation pending.

## Diagnostic Build 04
Three-second foreground deployment polling, versioned assets, matching HTML verification and guarded reload. Changed editable fields defer automatic reload until manual refresh; no user storage writes. Browser timing and deployment remain unverified.

## Diagnostic Build 05
Added side-by-side test pair and adaptive dimensions and gaps for both pairs across all profiles. Preserves shared padding, anchored controls and existing interaction state. Provisional minimum sizes and gaps; binary posture transitions, not continuous angle tracking. Added regression assertions; deployment and physical verification pending.

## Diagnostic Build 06
Four functional pages: Home, Workouts, Profile, Diagnostic. Global master and individual overlay toggles, posture simulation and measurements moved to Diagnostic. Timer remains visible globally for testing; session state retained across page navigation. Home card pairs adjust only while visible. No new persistent storage. Exact physical hinge alignment remains unresolved. Tests updated; verification pending.

## Diagnostic Build 07
Removed automatic midpoint fallback; matching segment axis and local fit required. Constant stacked pair target height prevents indirect displacement of cards 03/04. Flat side-by-side tracks use equal fractions. Explicit simulation retains labeled midpoint. Physical hinge guides fixed to viewport. Regression assertions revised for local-fit behavior; verification pending.

## Diagnostic Build 08
Added independent orange camera center-axis guides, default on under master guides. Uses existing camera reference and Safari offset; unknown camera omitted, offscreen axes clipped. No layout changes. Verification pending.

## Diagnostic Build 09
Navigation timer visibility toggle, default visible, countdown continues hidden. Release timer-only scroll clearance; bottom dock maximum 360px. Regression added; verification pending.

## Diagnostic Build 10
Stability mitigation for reported blank screen: bounded diagnostic redraws, asynchronous navigation geometry notification, error isolation, repeated tab-switch regression, Ubuntu 24.04 CI runner. Physical cause unconfirmed; verification pending.

## Diagnostic Build 11
Approved Apple × ChatGPT visual standard; monochrome icon-only destination capsule, separate circular timer control, neutral background and fine card outlines. Existing orientation anchors retained. No backdrop blur during stability testing. Physical fit and stability pending.

## Build 12
Recovered ONE-derived Home card arrangement from Build 94. Personalized local-time greeting, no tagline, neutral two-card dashboard, session profile name editing, timer toggle contrast and countdown ring. Diagnostic pairs relocated. No storage writes, no workout engine. Home hinge response, animated content resizing, physical validation pending.

## Build 13 — blank screen fix
Confirmed source defect: navigation selected every data-page element, including the shell after first navigation, and hid the entire app on switching destination. Restrict visibility changes to direct page panels. Browser tests previously failed on ambiguous selectors; scope them to actual panels and assert shell visibility and exactly one visible panel on repeated navigation. Physical confirmation pending.

## Build 14
Shared monochrome floating timer, separate circular countdown ring, animated scroll viewport clearance and timer visibility. Preserve countdown, orientation anchors and navigation. Browser tests extended for actual viewport resizing; physical fit and CI pending.

## Build 15
Replace navigation, timer, set-check and expansion glyphs with upstream Lucide 0.456.0 SVGs. No external runtime dependency. Verification pending.

## Build 16
Approved screenshot-inspired shared radius tokens: cards/grouped settings 24, regular buttons 16, small controls 12, pop-outs 32. Capsules, circular controls, hardware and spatial placement unchanged. Existing component surfaces retain their colors and spacing; new grouped settings and dark appearance are not introduced in this radius-only change. Physical verification pending.

## Build 17
Move timer toggle into shared navigation capsule in all profiles. Preserve independent countdown and visibility state, black active styling and blue ring. Ring sized to 42 CSS px to fit shared control. Floating timer bar and navigation anchors unchanged. Physical and automated verification pending.

## Build 18
Shared sticky page header with opaque background and content separation. Physical safe-area and scroll verification pending.

## Build 19
- Home-only edge-to-edge dashboard; equal flexible cards fill available space and resize with timer visibility. Existing orientation arrangements and minimum card sizes retained. Other screens, hardware and storage unchanged.
- Automated browser and physical acceptance pending.

## Build 20
- Shared sticky headline frosted glass on all four pages; preserve geometry, alignment, navigation, card layout and storage. Opaque fallback for unsupported browsers. Browser and physical acceptance pending.

## Build 21
- Shared headline glass extends to viewport top; sticky text retains calibrated top inset. Reduce surface opacity to 58%, blur to 12px and separator contrast. Preserve cards, navigation, timer and hardware. Browser and physical acceptance pending.

## Build 22
- Reduce shared headline glass background opacity from 58% to 15% on all pages. Keep 12px blur, text opacity, fallback and layout unchanged. Browser and physical acceptance pending.

## Build 23
- Refine shared headline glass using 15% opacity, 6px blur and 100% saturation, based on user screenshot. Preserve separator, text opacity, fallback and all layout geometry. Screenshot-derived tokens are approximate; browser and physical acceptance pending.

## Build 24
- Fix exposed top strip by moving scroll top padding into the actual sticky header and applying glass directly to the full-width header at top:0. Preserve headline text alignment and 15% opacity/6px blur. Master diagnostic guides default off, with individual categories retained. Browser and physical acceptance pending.

## Build 25
- Home-only cohesive layout: explicit full width, zero horizontal design margin, 8px card and content gaps, 12px headline gap, consistent 24px titles. Retain 16px card padding, 24px radius, 13px secondary text, flexible equal card allocation, safe insets, existing navigation and timer clearance. Exact 12px visual navigation clearance remains pending measurement. Browser and physical acceptance pending.

## Build 26
- Home 8px card margins, right-aligned date, blue history-driven streak and day detail, routine summary; expanded monochrome liquid timer with shared capsule token and 15-second controls; local private JSON importer, read-only history and routines. Navigation transitions refined. Hardware unchanged. Real data not committed. Browser/physical acceptance pending; workout engine, exact duration estimates and muscle metadata not implemented.

## Build 27
- Studio and Graphite Lime themes, latter default; persistent Profile appearance selector; monochrome streaks and theme-colored timer. No personal training data changes. Browser and physical validation pending.

## Build 28
Private paste importer for JSON and copied fenced batches. No personal data committed. Browser and physical testing pending.

## Build 29
Studio Dark added; Studio renamed Studio Light without changing stored preference. Graphite default unchanged. Theme-aware browser tint metadata and canvas background. Syntax checked; browser, deployment and physical verification pending.

## Build 30
Pure black Safari tint requested for every theme. No layout changes. Physical tint and deployment pending verification.

## Build 31
Studio follows system appearance automatically; two theme choices. Existing preferences remain compatible. No layout or storage migration. Syntax checked; deployment and physical verification pending.

## Build 32
Replace forced-black Safari tint with one theme-aware resolver used at startup, selection and system changes. Remove superseded active documentation rules. No layout or data changes. Resolver logic tested; deployment and physical tint pending.

## Build 33
Studio Dark timer text and icons remain white across the liquid boundary. Studio Light and Graphite Lime unchanged. Physical and deployment verification pending.

## Build 34
Added Obsidian Red as third selectable theme. Existing themes and data preserved. Resolver checks passed; physical appearance and deployment pending.

## Build 35
Timer gradient backdrop blur: 14px blur, 40px fade above timer, reserved scroll padding and theme-aware gradient. Sharp timer foreground, hidden timer releases reserve and hides glass. Static source checks passed; browser and physical verification pending.

## Build 36
Home reserves timer space in the actual content viewport instead of scroll padding, allows dashboard flex shrink and intrinsic card minimums, and excludes Home from timer glass. Other pages retain Build 35 glass. Source checks passed; browser and physical tests pending.

## Build 37
Navigation glass: 20px dock blur, 55% theme surface, 14px directional gradient with 40px fade, independent of timer. Home retains fixed dashboard clearance. Source checks passed; browser, deployment and physical verification pending.

## Build 38
Added Little Weather headline, SVG animations, permission-based Open-Meteo integration and forecast. JS syntax checks passed. Live API, browser rendering and deployment unverified.

## Build 39
Enlarged Home weather art (FP 48, FL1/FL2 56, UP/UL 64 CSS px), temperature and condition text. Replaced old sizing values. No behavior or hardware changes. Source checks passed; browser and physical fit pending.

## Build 40
Applied 24-second figure-eight motion to every weather illustration, with larger orientation-specific motion areas and slower internal weather animations. FP and FL sizes are compact adaptations of the approved large preview. JS syntax and source checks passed; browser fit and deployment unverified.

## Build 41
Corrected FP greeting compression by moving date to metadata row, reduced FP artwork height, removed intrinsic flex minimums that can force Home overflow, and added conditional 32px Home edge glass. Syntax and source checks passed; physical layout and deployment unverified.

## Build 42
Home is non-scrollable, with zero-minimum flexible card tracks and compact container-relative card content. Removed Home overflow glass and observer. Short landscape weather height reduced. Other pages retain scrolling and glass. Source and JS syntax checks passed; physical content fit and deployment pending.

## Build 43
Removed always-active scroll geometry transitions. Timer toggle alone enables a bounded resize transition; navigation cancels it before changing the visible page. Re-selecting the current destination is a no-op. No card, weather, hardware or storage changes. JS syntax and source checks passed; actual Safari twitch and deployment remain unverified.

## Build 46
- Shared Home/timer horizontal inset fixes the FP mismatch (16 CSS px rather than 8 for the timer); other profiles retain 8 CSS px. Borderless cards and subtle timer/dock outlines follow approved ChatGPT styling. No hardware, storage or interaction changes.
- Added browser alignment and border assertions. Browser execution and physical acceptance not verified in this editing session.

## Build 47
- Shared card radius 24 → 32 CSS px to approximate the supplied ChatGPT reference; all other radii and geometry unchanged. Added browser token assertion; execution and physical acceptance pending.

## Build 48
- Global component tokens: 40px pop-ups with 24px glass blur, 20px buttons, 32px settings groups, shared row spacing/type/outline and separators. Applied to existing Profile groups, controls and dialogs; future native anchored menus not implemented. Existing calibration and state unchanged.
- Added browser assertions for settings and popup styling; execution and physical acceptance pending.

## Build 49
- Shared system typography tokens, clearer hierarchy, medium actions, regular settings and matching timer overlay font. Retain adaptive Home type and geometry. Added browser assertions; execution and physical acceptance pending.

## Build 50
- Home-specific readability, adaptive padding, grouped workout text and theme primary action; FP compact weather and unbroken unknown temperature. Existing anchors and storage preserved. Browser and physical acceptance pending.

## Build 51
- Compact FP greeting/date grid, bounded side-by-side weather and bottom alignment, no changes to other orientations or hardware. Added FP bounds checks; automated execution and physical acceptance pending.

## Build 52
- Explicit second greeting line, editable saved display name in Profile, blank fallback and safe storage merge. Added persistence and geometry assertions. Automated execution and physical acceptance pending.

## Build 53
- Shared continuous squircle corners on rectangular components where CSS corner-shape is supported; original radius fallback otherwise. Capsules unchanged. Added conditional browser assertions; execution, Safari support and physical acceptance pending.

## Build 54
- Approved action and achievement card designs with adaptive sizing, hero Play button, separate streak value/unit, seven day markers and today ring. No invented history. Regression assertions added; physical fit pending.

## Build 55
- Unified timer-to-dock spacing to 8 CSS px vertically or horizontally, preserving navigation anchors, capsule dimensions and timer/card alignment. Added geometry assertions across all profiles; execution and physical acceptance pending.

## Build 56
- Three primary tabs, nested Diagnostics, blank Workouts, real history-derived Progress chart, consistency and insights. Existing imported records preserved. Muscle mapping and body measurements explicitly unavailable pending sources. Adaptive fit and automated verification pending.

## Build 57
- Training replaces Workouts; original dumbbell outline presented horizontally. Existing data and all layout profiles unchanged. CI and physical acceptance pending.

## Build 58
- Consolidated 22 overlapping FP headline rules into a single composition; approved greeting, name, date, weather art and temperature sizing. Existing weather animations and hardware calibration retained. 124 px weather column selected to accommodate the requested 64 px artwork and temperature. Browser and physical fit verification pending.

## Build 59
Approved weather removal and typography refinement; physical acceptance pending.

## Build 60
- Home replaces Progress; screenshot-based intrinsic cards, scrolling, restored timer/navigation glass, removed fixed dashboard rules. Existing data and calibration preserved. Reference width is responsive; consistency height inferred from visible content. Browser and physical verification pending.


## Build 61
Default public demo snapshot of 35 Hevy workouts and seven routines, independent personal/demo storage, mode selector, source anomaly warning. CI/browser/Pages/physical verification pending.


## Build 62
Compact global headline: standard top padding 8px, FL1 Native 76px and unknown fallback 16px retained. All ten profile values checked in isolation; CI and physical verification pending.


## Build 63
Profile grouped settings reference design and dedicated subviews; retained import and history controls. Syntax and required DOM IDs checked; CI/browser/Pages/physical verification pending.


## Build 64
Floating Appearance and Training mode menus, Studio Dark settings surface refinement, unchanged hardware/storage. Syntax and DOM IDs checked; browser, CI and Pages pending.


## Build 65
Remove navigation timer button; retain standalone rest timer. Replace superseded toggle regression with three-button, visible-timer and countdown continuity checks. Syntax checked; full CI and deployment pending.


## Build 66
Clear translucent navigation, sliding selection lens, no nav blur. Preserved timer, data and geometry. Added browser assertions for lens alignment and removed blur; syntax checked, CI and Pages pending.


## Build 67
Refine clear navigation glass using screenshot-inspired tonal gradients and edge reflections; existing lens motion retained. Static CSS checks passed; browser, deployment and physical acceptance pending.


## Build 68
Increase shared Profile settings labels and values from 18 to 19 CSS px, including floating choices. Regular weight and layout tokens unchanged. Screenshot-derived estimate; automated and physical acceptance pending.


## Build 69
Responsive Safari continuous-corner approximation; radius and layout tokens retained, theme-derived SVG outlines, capsule and focus exclusions. External shadows may be clipped; CI and physical validation pending.


## Build 70
Apply approved navigation glass settings: 8px blur, 10% tint, 30% reflection. No workout logic changes.

## Build 71
Simplify Diagnostics; preserve engineering fixtures via explicit test URL. Browser and physical acceptance pending.

## Build 72
Unify standard card radius at 28px; consolidate Home CSS and update radius regression expectations. Browser and physical acceptance pending.

## Build 73
Add persistent Profile timer switch and active-session override; retain countdown state and remove hidden timer clearance. Browser and physical verification pending.

## Build 74
Match navigation to Profile material, remove edge glow and retain blur and motion. Browser and physical acceptance pending.

## Build 75
Remove Home mode label and its rendering; retain Profile mode controls. Browser and deployment verification pending.

## Build 76
Disable interface text selection; preserve editable field selection. Browser and physical acceptance pending.

## Build 77
Restore signature accent and left-aligned headlines. Browser and physical acceptance pending.

## Build 78
Move Home date to trailing column and bold weekday. Browser and physical verification pending.

## Build 79
Symmetric Home date alignment and abbreviated month. Browser and physical acceptance pending.

## Build 80
Consolidate primary and detail headline geometry and retain detail actions. Browser and physical acceptance pending.

## Build 81
Repair invalid global token selector and bound headline geometry. Physical and browser acceptance pending.

## Build 82
Match horizontal dock to Diagnostics settings card geometry, retain rail calibration and selection lens. Browser and physical acceptance pending.

## Build 83
Approved compact Workouts cards and adaptive grid, shared tokens and Lucide controls. Browser and deployment verification pending.


## Build 84
Approved compact routine cards; obsolete count/play CSS and markup removed. Browser regression expectations updated for new approved measurements, wrapped summary and 44px hit targets. JavaScript syntax and static checks passed; CI, deployment and physical acceptance pending.


## Build 85
Compact expanded exercise editor, set type and rep range menus, rest and notes. Syntax checks passed and browser assertions added; CI and deployment pending.


## Build 86
Emoji-free displayed workout titles. Syntax and normalization examples passed; browser and deployment pending.


## Build 87
Apply approved global radius and compact internal alignment; update regression assertions. Static CSS and JavaScript syntax checks passed; CI and deployment pending.


## Build 88
Two-column routine grid, vertical deduplicated labels, last-trained date and full-width Start. Syntax and helper checks passed, regression assertions updated; full CI and deployment pending.


## Build 89
Approved FORM art direction: Apple-native clarity, architectural precision and athletic energy. Studio porcelain canvas #F5F5F7, silver line #D8DADD, Graphite canvas #191B1D, surface #282B2D, lime #D5F578. Semantic chart blue #3487F6, green retains existing theme contrast variants, amber #F5AA42, purple #A18AF5. Routine Start uses shared primary/on-primary tokens. Preserve existing Studio system-following behavior, Obsidian option, text contrast tokens, typography sizes, motion, layout and hardware calibration; no storage or workout logic changes. Existing theme choice is retained. Browser, deployment and physical verification pending. Correct stale HTML build metadata and synchronize version manifest and asset URLs. Static token and version checks only; full regression testing pending.


## Build 90
Home performance chart uses a chronological blue opacity ramp from 35% to 100%, matching the approved reference’s graduated bars. Bar heights, zero handling, bucket labels and metrics remain unchanged. Performance card uses canvas-colored material with a subtle inset outline; consistency retains filled material with the same outline. Preserve card geometry, chart dimensions, timer, navigation, theme selection and all data. No circular timer redesign in this change. Browser and physical verification pending.

## Build 91
FP Safari headline nominal center aligned with provisional camera Y48; date retains bold weekday above abbreviated date. Diagnostics raised above shell UI. Other layouts and storage unchanged. Browser, deployment and physical acceptance pending.

## Build 92
FL1/FL2 Safari headline nominal center Y48; FL2 uses mirrored lower camera reference. Preserve Native and unfolded calibration. Browser, deployment and physical acceptance pending.

## Build 93
Small muted build number below shared primary and detail headlines; camera row preserved. Browser, deployment and physical acceptance pending.

## Build 94
Adopt approved ChatGPT-inspired Home typography (20px card titles, 32px metrics, 17px units and segments, 15px trend, 14px weekly summary). Existing headline/date/build sizes and specialized compact screens retained. Browser, deployment and physical acceptance pending.

## Build 95
Compact green consistency card, shared filled Home surfaces and continuous corner outline repair. Updated stale headline regression to reflect approved Builds 91–92. No training data or streak logic changes. Browser, deployment and physical acceptance pending.

## Build 96
Repair persistent Home corner outline clipping using independent foreground paint; orange current-day ring with green completed fill. No training or storage changes. Browser, deployment and physical acceptance pending.

## Build 97
Orange filled streak days and orange flame/current-day ring. Replace Home card host clipping with single independent SVG fill/stroke layer. Retain 28px radius and shared material. Browser/deployment/physical acceptance pending.

## Build 98
Home CSS-first simplification: one material/border/radius, native continuous corners with standard rounded fallback, no Home JS painting, consolidated streak tokens and stale date declarations. Browser checks now assert actual CSS paint and lack of generated corner layers; Build 97 unit passed and both browser jobs failed, exact failure logs not available at edit time. No training data or layout calibration changes. Physical acceptance pending.

## Build 99
Unified responsive inline SVG Home card paint; generic CSS paint excluded; mutually exclusive initialization fallback. Retains existing layout and data. Build 98 unit passed, Chromium and WebKit failed (exact logs unverified). Build 99 browser/deployment and physical acceptance pending.

## Build 100
Screenshot-calibrated Home radius 24px, cubic control ratio .38, shared responsive SVG and existing outline retained. No training or layout changes. Browser and physical acceptance pending.

## Build 101
Approved global card geometry tokens, softer screenshot-matched Studio outline, separate internal divider, reusable renderer opt-in. Dark shades selected as design defaults. Home migrated; other pages not modified. Browser/deployment and physical acceptance pending.

## Build 102
Consolidate active global surface standard in DESIGN.md; migrate navigation/timer surface paint to shared SVG, remove competing legacy dock paint and duplicate icon styling. Preserve geometry anchors, timer state, lens and blur. Build 101 browser logs confirmed stale accessible Training label; corrected tests to Workouts without weakening assertions. Browser/deployment and physical acceptance pending.

## Build 103
Replace dark orange streak fill with classic Apple system orange #FF9500. Single accent token, regression expectation updated. White checkmarks retained as approved; contrast review and browser/deployment acceptance pending.

## Build 104
Align visible header signature to Home/Workouts outer card edge; consolidate duplicated scroll/header margins and date visibility. Preserve camera alignment, theme and training data. Browser and physical verification pending.

## Build 105
Align Home greeting and build label to both cards' inner content edge using shared padding and outline tokens. No card size, hardware or data changes. Browser and physical acceptance pending.

## Build 106
Fix compact routine/editor article padding conflict; consolidate shared SVG surface class, redundant settings/date/theme declarations, remove nine unused tokens and redundant hidden selectors. Correct stale browser assertions to approved current Home/Workouts behavior; add explicit routine/editor padding and margin checks. Preserve legacy geometry for unmigrated cards. Archive full historical design and consolidate active standards. Browser/deployment and physical acceptance pending.

## Build 107 — Build 106 stabilization
Chromium Build 106 failed at transient editor dialog removal after Escape; WebKit timed out returning Home after the editor sequence. Replace deferred-only modal cleanup with one idempotent synchronous dismissal path for Escape/outside/selection, retaining native close cleanup. Regression tests wait for detachment, assert removal/focus restoration, exercise outside dismissal and assert unchanged editor cancellation returns to library with no open modal. All original assertions retained; profile logging added. No CSS, design geometry, storage or workout engine changes. Browser and deployment verification pending; local repository access unavailable.

## Restart design review — simplified global tokens (documentation only)
Approved consolidation into Geometry, Sizes and Spacing in design/restart/DESIGN.md. All existing approved values and component inheritance retained; settings minimum row height references large size, and circular/capsule defaults reference standard size. Screenshot-derived estimates distinguished from FORM design choices. Existing runtime design authority, application, build number and storage unchanged. No runtime verification claimed.

## Restart design review — permanent component identity (documentation only)
Explicitly approved identical shared card geometry across all pages, orientations, environments and themes; prohibit local radius overrides and require global changes to propagate. Existing dimension clamp retained. Runtime and build unchanged; implementation verification pending.

## Restart design review — SVG/CSS ownership (documentation only)
Approved explicit permanent separation of SVG surface rendering and CSS layout, typography and tokens in the single global component system. No competing CSS corner overrides. Runtime, root design authority, build and storage unchanged; implementation verification pending.

## Restart review — retained card layout scope (documentation only)
User requested complete reset while retaining card layouts. Pinned existing layout reference; global surface standard replaces legacy styles. No runtime change or storage modification in this commit.

## Build 108 — clean Home and Profile reset
Promoted approved global system to sole root DESIGN.md; removed separate restart document. Studio only, system light/dark. Home layout and read-only metrics retained; Profile Username and Diagnostics only. Removed legacy interface modules and tests from active tree, available in Git history. No storage migration or deletion. Detail actions deferred; reset integrity CI, deployment and physical checks pending.

## Global design review — semantic buttons (documentation only)
Approved Primary, Secondary, Selection and Destructive as shared variants of the existing button component. Selection uses selected-only surface without outlines. Geometry and size tokens unchanged; runtime application and contrast verification pending.

## Global design review — unified button radius (documentation only)
Approved the existing 16 px nominal continuous squircle-style button radius for compact, standard and large buttons across all semantic variants. Shared dimension clamp retained; true circles/capsules unchanged. No new radius token or runtime change.

## Step 01 — Design specification cleanup (documentation only)
Consolidated global inheritance, rendering ownership, geometry, sizes, spacing and semantic variants; moved appearance colors to their single owner; grouped unresolved items and calibration notes. Clarified that outline visibility does not alter the shared geometry reference inset. All approved measurements, semantic variants, Studio-only behavior, page scope and layout baseline retained. No runtime code, build, hardware or storage changes; implementation verification reserved for subsequent approved steps.

## Build 109 — Step 02: global token ownership
Moved the curve extent multiplier into the root CSS tokens and removed JavaScript design defaults; renderer now receives ratio and multiplier explicitly. Consolidated identical card content-inset declarations without changing specificity outcomes or layout values. Added static token ownership and parameter sensitivity regressions; retained existing reset tests. Updated DESIGN.md implementation ownership and build markers atomically. No changes to approved geometry values, page compositions, semantic appearances, hardware or storage. Unreviewed layout and typography values remain provisional. Step 03 SVG geometry repair is not included. Reset integrity CI, deployment and physical acceptance reported separately.

## Build 110 — Step 03: shared SVG geometry
Removed rounded integer measurements and local token reads; use fractional bounds and root geometry tokens. Added explicit surface family dispatch, invalid geometry handling, true circular/capsule support and lifecycle registration for inserted/revealed/resized surfaces. Scoped nested SVG paint selectors to direct children. Added reset-integrity geometry regressions. No approved token, layout, semantic appearance, hardware or storage changes. Step 04 deferred; browser and physical acceptance pending.

## Build 111 — Step 04: semantic button appearances
Implemented global Primary, Secondary, Selection and Destructive CSS variants; removed conflicting generic selected paint and page-local selection text styles. Assigned existing Home selectors and navigation to Selection, Save name to Primary and back actions to Secondary. Kept settings rows on grouped surfaces; no destructive action introduced. Added static appearance/assignment and calculated contrast checks. Geometry renderer, layouts, sizes, hardware and storage unchanged. Step 05 deferred; reset integrity, deployment and physical verification separate.

## Build 112 — Step 05: component dimensions
Removed Home selector height override; standard button/capsule size is inherited globally with compact and large configuration, independent compact paint and minimum hit host, standard square circles, shared input and settings minimums and 44-by-44 diagnostic checkbox targets. Centralized content-card/settings inset selector while retaining provisional navigation container padding. Renderer measures compact paint independently without changing the curve formula or semantic appearances. Existing internal padding, typography and local arrangements retained; no new controls, hardware or storage changes. Added static dimension regressions. Browser measurement and physical acceptance pending; Step 06 deferred.

Build 112 verification correction: initial CI passed six tests but the new dimension assertion selected a comma-list suffix rather than the exact circle selector. Corrected the test helper to require an exact unique selector, preserving every dimension assertion; no runtime changes.

## Build 113 — Step 06: final global component consistency audit
Reviewed authoritative DESIGN.md, shared CSS, renderer, page markup, selection handlers and reset tests. Fixed compact paint height so it grows with content while retaining the nominal compact/target difference, and enforced the editable input minimum width. Added adaptive geometry and active-surface/build consistency regressions; retained all existing assertions with updated compact implementation checks. No approved design token, geometry formula, semantic color, page scope, canonical hardware or storage changes. Existing input horizontal padding remains provisional; navigation and layout calibration are out of this component audit. Browser and physical acceptance pending.

## Build 114 — Global typography
Saved approved ten-role typography hierarchy and line heights to DESIGN.md. Implemented root-owned relative font tokens, semantic role consumers, shared system font and tabular numeric formatting; removed local font sizes including chart labels. Existing constrained navigation rail maps provisionally to Micro, diagnostic report uses system Micro. Preserved nominal geometry, semantic paint, layout rules, hardware and storage. Added static typography ownership and scale regressions. Browser and physical typography/accessibility acceptance pending.

## Build 115 — Typography verification correction
Build 114 deployed but reset CI failed because the button typography declaration introduced a second identical button selector. Consolidated it into the existing shared button rule without changing the cascade outcome, approved values or assertions. Build markers advanced for the CSS change; DESIGN.md remains unchanged because its approved rules already require single ownership. Browser and physical verification remain pending.

## Build 116 — Global spacing
Saved approved 4/8/12/16/24/32 spacing scale and component defaults. Shared button/capsule horizontal padding and centered labels, input 17 px inset without double native padding, compact card opt-in, stack roles, metric baseline gap, settings row alignment and label-axis dividers, and 32 px settings group separation. Removed local button padding overrides including rail; narrow rail may wrap pending navigation review. Preserved local screen arrangements, existing diagnostic icon size, geometry, typography, semantic paint, hardware and storage. Added reset-scope spacing checks. Physical/browser layout and accessibility acceptance pending.

## Build 117 — Global interaction states
Approved pressed, focus, disabled and loading tokens saved. Shared same-contour overlay and masked focus ring, native outline fallback, disabled opacity and capture guards, static radial busy lifecycle with accessible status. Contrast check exposed Light destructive pressed failure (3.68/3.97); suppress overlay only there until a visible alternative is approved. No artificial loading, animation, geometry, typography, spacing or storage changes. Browser and physical acceptance pending.

## Build 118 — Global motion
Saved approved timing, easing, component transition, loading and reduced-motion/interruption rules. Added shared CSS roles and reusable FormMotion helpers; applied release/crossfade and busy spinner motion to current component system. Existing reset has no real async submit or exercise expansion; helpers are available without fake operations. Track size changes settle rather than scale corners; navigation choreography remains pending. Replaced pre-motion no-keyframes assertion with exact approved animation whitelist and added motion integrity checks. Hardware, storage, typography, spacing, geometry and semantic palette unchanged. Browser and physical acceptance pending.

## Build 119 — Global navigation
Approved icon-only Home/Profile navigation with accessible names, decorative icons, shared geometry, sizes, semantic selection and motion. Removed rail text sizing/wrapping and minimum-target override. All ten placement profiles, existing offsets, storage and hardware unchanged. Provisional 24 CSS px icon box fits current rail; optical calibration, browser and physical acceptance pending. No new destinations or choreography.

## Build 119 — Documentation amendment
Restored the retained Duo hardware and orientation reference to active DESIGN.md section 00, cross-checked against src/hardware.js. Distinguishes physical point references from browser CSS dimensions and retains unverified Native safe areas and unknown unfolded camera positions. Documentation only; no runtime or build-number change.

## Build 120 — Shared headline
Approved shared headline alignment and inline build indicator. Signature aligns with outer card axis, title with inner axis, Home date with outer trailing axis. Preserve existing top calibration, effective margins, navigation and hardware. Static regression checks cover shared markup and all ten detection/layout configurations. Actual browser wrapping and physical calibration pending.

## Build 121 — Stable headline alignment
Separate first-line alignment from wrapping build text; preserve all ten top references and effective margins, consolidate margin ownership in layout.js. FP Safari screenshot revealed whole-row centering defect. Native and physical browser acceptance remain pending. No hardware, card or navigation changes.

## Build 122 — Wrapped build marker alignment
FP Safari Build 121 screenshot confirms primary headline and signature alignment to camera-center guide. Remove wrapped build indentation via collapsible inline whitespace, retaining shared 8 px inline gap. No change to first-line anchor, calibration, navigation, storage or card design. Static checks and device wrapping acceptance are separate.

## Build 123 — Review orientation metadata
Add detected orientation and environment beside the build number globally, using the existing detector, shared header and current wrap styles. Unknown fallback, all ten configurations covered by static/unit integrity checks. Build 122 FP Safari wrapped alignment visually accepted from screenshot; longer Build 123 metadata and remaining configurations need physical acceptance. No storage, navigation, hardware or layout changes.

## Build 124 — Unfolded Safari detection
Build 123 physical screenshots confirm FP/FL1/FL2 Safari headline alignment and label behavior. UP/UL reported Unknown: layout 681×885 / 883×681 at scale .9818799495697021, angles 0/270 respectively, bottom safe inset 34. Add tightly constrained observed-scale fallback, keeping canonical reference sizes and folded/native detection unchanged. Expose normalized layout, classification source, raw visual validity and document/shell bounds. Nonpositive visual heights (-83.5/0) and scale root cause remain unresolved; no navigation or geometry changes. Physical revalidation pending.

## Build 125 — Revert scaled detection; fixed-scale review
At user request revert Build 124 detection and diagnostic changes to Build 123, preserving all orientation labels and hardware/layout references. Request initial/minimum/maximum scale 1 and user-scalable=no through viewport meta. Browser may override restrictions; no guaranteed zoom lock or root-cause fix. Retest UP and UL on physical Duo. No data changes. Production accessibility review pending.

## Build 130 — Studio Glass navigation
Three destinations, empty Workouts page with shared headline, expanded horizontal bar and compact right rail, shared SVG highlight, pointer tracking and reduced-motion support. Physical acceptance pending.

## Build 131 — Safari navigation placement
Center FL1 and FL2 right rails vertically within safe viewport bounds; retain expanded bottom navigation for FP, UP and UL. Native placement, hardware geometry and Studio Glass interaction unchanged. Physical acceptance pending.

## Build 132 — Navigation cascade correction
Explicit shell-owned navigation selector outranks the shared relative surface rule. Retain all orientation anchors, geometry, motion and content. Physical acceptance pending.

## Build 133 — Hide scroll indicators
Hide app content scrollbars in all orientations while retaining scrolling and navigation placement.

## Build 134 — Tap feedback correction
Suppress Safari native tap highlight within the shell and duplicate global press paint on navigation only; retain Studio Glass selection motion and normal press feedback elsewhere.

## Build 135 — Studio Flow
Training Performance uses shared moving selector surfaces, real-history line and gradient chart, coordinated metric transitions, reduced motion, and suppressed duplicate selector press paint. No storage or hardware changes. Browser and device acceptance pending.

## Build 136 — Progress destination
Rename the existing Home analytics destination to Progress, including shared title, chart icon, routing and CSS identifiers. Retain date, card compositions, three destinations and all orientation placements.

## Build 137 — Official Lucide icon registry
Pin official Lucide 0.468.0 SVG geometry locally; centralize named UI icons and CSS sizes, retain licenses, update SVG favicon. Existing raster launcher artwork retained pending regeneration. No navigation geometry changes.

## Build 138 — Persistent shared headline
Move shared header outside scrolling content; use a natural-height shell grid row with existing calibrated margins and gap. Preserve navigation anchors, scroll indicators, icons, and card alignment.

## Build 139 — Adaptive Studio Glass
Shared headline and navigation material tokens, measured headline reserve with content passing beneath, exact SVG navigation clip, light/dark and accessibility fallbacks. Preserve geometry, card surfaces and existing navigation motion.

## Build 140 — Refined glass and headline
Apply approved 20 px headline, 20 px signature and raised FP Safari alignment; refine glass tint, blur, directional illumination and selection gradient. Preserve other orientation offsets and accessibility fallback.

## Build 141 — Portrait navigation safe-area alignment
FP Safari and UP Native/Safari navigation use zero additional bottom clearance while retaining system safe insets. Preserve landscape and rail anchors, content clearance, glass, and geometry.

## Build 142 — Adaptive Glass Rim
Increase navigation edge separation globally with theme-adaptive 1 px shared SVG stroke and subtle directional highlight. Preserve all geometry and safe-area anchors.

## Build 143 — Single-line Progress date
Use a compact muted weekday/date caption on the shared headline axis; preserve title, build metadata wrapping, glass, geometry and orientation calibration.

## Build 144 — Chat Pill navigation and date baseline
Use shared capsule paths, 68 px cross-axis dimension, 52 px controls and .5 px optical perimeter. Update rail reservation and scroll clearance. Align date to title using CSS first baseline.

## Build 145 — Studio Touch Motion
Preview selection on touch-down, track drag from touched target, commit once on release and restore on interruption. Add isolated pointer lifecycle regressions.

## Build 146 — Rebuilt navigation motion
Single captured pointer lifecycle, translation-only capsule motion, optical touch feedback, direct drag and release selection.

## Build 147 — Targeted headline clearance
Reduce FL2 Safari top from 26 to 5 px and UP/UL Safari from 8 to 5 px. No other layout or motion changes.

## Build 148 — FL1 Safari headline alignment
Match FP Safari top and internal axis in FL1 Safari only; retain camera exclusion and synchronize diagnostic guides with rendered shell-relative bounds.

## Build 149 — FL1 Safari camera-centered headline
Apply Native camera-aware composition within Safari's protected viewport; remove obsolete FL1 headline-axis CSS override and retain shared typography and geometry.

## Build 150 — Signature headline
Approved uppercase shared page headline and lighter card title; tighter signature spacing, unchanged hardware and layout profiles. Updated release metadata and static assertions. Browser and physical acceptance pending.

## Build 151 — Workouts layout
Added approved adaptive Workouts layout with read-only saved routines and explicit empty state. Shared global geometry and typography; unavailable actions disabled. No storage writes. Static assertions updated; browser and physical acceptance pending.

## Build 152
Approved routine cards, emoji-free presentation and shared curated primary-muscle classification. No runtime editing or start action. Static tests added; CI and physical acceptance pending.

## Build 153
Moved Add routine to Workouts headline; removed redundant section label. No hardware or data changes. CI and physical acceptance pending.

## Build 154
Fix routine Start surface being resized to icon dimensions; use shared icon factory for dynamic icons. Actions remain disabled. Browser acceptance pending.

## Build 155
Move empty workout action to bottom, remove filled surface, use standalone play icon. No data or hardware changes. CI and physical acceptance pending.

## Build 156 — Digital Paper routine editor

- Open a saved routine in a floating full-screen card. The pencil switches the existing fields to edit mode while preserving their geometry. Shared motion settles immediately when reduced motion is enabled.
- Edit routine details, exercises and sets. Explicit Save updates the selected routine in the active dataset. Cancel discards the draft. Storage errors and concurrent edits keep the draft open.
- Add data and browser regressions, restore the malformed headline integrity assertion, and include Chromium and WebKit in GitHub Actions. Physical Duo and iOS Safari acceptance remain pending.

## Build 157
Extend FP Native/Safari scroll-content article card surfaces by 8 CSS px per side, preserving content axes and existing navigation/viewport constraints. Update release metadata and static regression coverage. Browser and physical acceptance pending.

## Build 158
FP Native and Safari scroll-content article card surfaces span the measured shell width, including drawable safe-area and Native rail reservation regions behind the navigation. Equal inline padding compensation preserves the original content axes, including the rail clearance. The shell still clips at the measured viewport; Safari cannot paint outside it. Hardware references, navigation, headline, vertical spacing, shared SVG renderer and other profiles are unchanged. Supersedes Build 157's 8 px extension. Browser and physical acceptance pending.

## Build 159
Revert both FP card expansion experiments (Builds 157 and 158) at user request. Restore Build 156 stylesheet and active design/architecture rules exactly; remove expansion assertions and retain a guard against reintroduction. Keep release metadata monotonic for update detection. No hardware, user data or workout changes. CI and physical acceptance pending.

## Build 160
Workouts overview: card body and accessible title button open existing Digital Paper editor; ellipsis opens management actions Duplicate, Move up/down, Delete with confirmation. Management reads current storage, rejects stale routines, uses existing dataset lock where available, and preserves workout history. Start occupies full card content width and remains disabled pending real session engine. Retain original FP layout and adaptive landscape grid. Browser and physical acceptance pending.

## Build 161
Digital Paper uses a stationary routine header, muscle summary, exercise title rows and Set/kg/Reps/Rest grid. Pencil and check share the same header slot; cancel and close share a second slot. Editing changes field paint and reveals reserved controls without changing primary grid geometry. Rest is an exercise-level value synchronized across rows. Advanced set fields and notes remain in expandable details; explicit edits to structure may change height. Start is disabled pending the session engine; edit mode replaces it with Add exercise. Existing draft, validation and persistence retained. Browser and physical acceptance pending.


## Build 163 — Digital Paper exercise refinement
Set numbers occupy an adaptive column with the shared 44 CSS px minimum target; value columns share remaining space equally with the shared 4 px gap. Advanced set fields and removal are contextual overlays in edit mode, not in-flow detail rows. Primary grid geometry is retained across modes. Existing rest synchronization, validation, storage and main-branch workout availability are unchanged. Browser and physical acceptance pending. The workout engine branch is not merged.


## Build 164 — Coordinated routine paper motion
Retain the full usable-shell modal, stationary edit geometry, and original routine grid. View close uses the shared chevron-down icon; edit cancellation retains X. Morph actual source-card bounds to modal bounds and back via Extended/Standard motion. Reserve the measured modal height in the source grid slot during expansion; animate displaced cards to their new positions and restore the slot on collapse. Blur the underlying header, scroll region and navigation by 7 CSS px, not the paper. Reduced motion settles immediately. Save/cancel persistence and unavailable workout-start behavior are retained. Browser and physical acceptance pending.


## Build 165 — Emoji-free routine editor names
Reuse the shared title sanitizer in routine and exercise name fields in view and edit modes. Explicit Save persists sanitized names; opening or cancelling does not write storage. Notes and other fields are unchanged. Emoji-only names require a valid replacement. Browser acceptance pending.


## Build 166 — Approved routine card and compact editor
Collapsed header uses borderless 16 CSS px pencil and down-chevron with 44 px targets and 4 px gap, centered on the 18 px name; muscle summary full width, counts combined. Pencil opens directly in edit mode. Expanded header retains a 64×44 px Pencil/Save slot, 64×36 px monochrome Save capsule, 44 px Collapse/Cancel slot and 18 px name. Header and footer remain fixed, exercise body scrolls, 24 px section gap, 44 px set targets with 36 px visible selected-surface paint and 8 px corners. Routine management moves into editable Routine details with existing confirmation and transaction safeguards; unsaved edits must be explicitly discarded before management. Existing workout Start stays disabled until the engine is implemented. Existing hardware geometry and storage schema unchanged. Browser, deployment and physical acceptance pending.


## Build 167 — Compact routine cards and clean Digital Paper
Replace routine-specific CSS with one component section. Overview uses a 92 px action column (two 44 px targets plus 4 px gap), right chevron, 48 px Start below controls, left metadata and no divider. Expanded paper uses measured shell bounds and safe insets, fixed header/footer and scrolling exercise body. Restrict icon sizing to Lucide SVGs so shared surface SVGs retain dimensions. Save uses 64×36 px capsule inside 64×44 px slot. Numeric fields retain 36 px visible paint inside 44 px targets. Add set is a plain text action; Add exercise uses plus. Hide unused edit-only rows in view and move routine details to the end; lower exercise positions may shift in edit mode. Preserve storage, transactions, 320 ms morph and 7 px blur. Start stays disabled pending session engine. Browser, deployment and device acceptance pending.


## Build 168 — Routine alignment and pointer focus
Remove the related-stack attribute from the routine title button; use row flex, start justification and center alignment within the existing 44 px header. Keep keyboard focus indicators; suppress routine card and paper focus paint after pointer input, including restored focus on collapse. Existing geometry, motion, storage and Start availability unchanged. Browser and device verification pending.


## Build 169 — Shared routine header and minimalist exercise editing
Collapsed title bar expands; pencil is expanded-only. View title bar collapses, edit title remains editable. Shared 44 px header, 17 px outer inset, 18 px medium title, 16 px icons, 44 px targets, 4 px gaps; 64×36 Save surface extends left of the 44 px pencil slot, while title origin and right chevron/cancel axis remain fixed. Chevron rotates and pencil fades using extended motion. Exercise cards reserve identical padding and five-column geometry in view/edit; edit outlines use 16 px radius and 1 px stroke, 24 px exercise gap, 36 px gray input surface with 8 px radius. Direct borderless red trash and X use existing adaptive destructive token, share the right 44 px column, mutate only the draft and renumber. Last deletion can be undone; notes remain available under routine details, advanced set fields via set number. Add set space reserved to avoid edit-mode row shifts. Structural edits can change height. Preserve original storage, shell calibration, save/cancel and disabled Start. Browser, CI, deployment and physical acceptance pending.


## Build 170 — Compact labeled Studio Glass and shared routine summary
Replace full-width horizontal navigation with centered 240×58 CSS px capsule, 4 px internal inset, zero inter-button gap, 24 px icons, 11 px labels, 1 px rim and Extended 320 ms selection translation. Retain SVG surface renderer, adaptive glass/opaque fallback, pointer tracking, accessible tab names and existing destinations. Existing rail configurations retain their calibrated right/top/center anchors and use transposed compact 58×240 geometry, constrained by safe viewport height; long rail labels may truncate at available width. Horizontal dock centers within safe left/right bounds and retains existing bottom offsets. Preserve hardware calibration and scroll clearance. Routine muscle summary uses the same Caption 14/20 regular and muted foreground in collapsed, expanded and edit states, including matching unclassified wording; wrapping may differ with width. Browser, CI, deployment and physical acceptance pending.


## Build 171 — Progressive navigation backdrop
Add a shell-owned, noninteractive decorative backdrop below the existing dock and headline, above scrolling content. A 112 CSS px region plus corresponding safe inset fades toward bottom in horizontal layouts and toward right in rail layouts. Three masked backdrop-filter layers use 2/4/8 px blur and adaptive canvas fade; unsupported filter/mask falls back to a canvas gradient. Reduced transparency or increased contrast hides the decorative backdrop. Existing 24 px glass blur, capsule geometry, navigation positions, interaction, scroll clearance, hardware and storage are unchanged. This is a web approximation of the approved screenshot reference; actual composited blur, Safari behavior and device acceptance remain unverified. Browser, CI and deployment verification pending.


## Build 172 — Full-width collapsed routine summary
Collapsed routine card now has three rows: existing title/chevron header, full-width muscle summary, and counts/Start footer. Preserve Caption 14/20, muted foreground, 24 px card radius, 17 px inset, 44 px header controls, existing 8 px stack gap, 12 px column gap, 92×48 px Start button and natural adaptive height. Remove obsolete routine-information wrapper and CSS. Expanded editor, transitions, draft persistence, navigation, hardware calibration and disabled Start remain unchanged. Browser, CI, deployment and physical acceptance pending.


## Build 173 — Expanded Digital Paper exercise controls
Expanded routine title uses shared Page Headline; collapsed title and muscle caption unchanged. Each exercise has inline timer and note controls, no repeated Rest column; timer popover uses 224 px width, 28 px corners, 40 px wheel rows, 0–10 minutes and 00/15/30/45 seconds, Off/Done. Anchored mini menus for weight unit, repetition mode and set type use adaptive width, 20 px corners, 44 px rows and 24 px glass blur with solid fallback. Weight is stored in kg; optional exercise weight_unit and rep_mode preferences are written only on explicit Save; default currently kg (Profile unit setting not implemented). Existing imported values retained unless edited; range fields remain separately editable and prior range metadata preserved when switching to single. New normal sets copy previous kg/reps/range; row insertion/removal animates via shared Standard motion, undo retains draft values. Note disclosure is inline. Preserve existing save/cancel and hardware/navigation. Active workout rest countdown remains unavailable pending session engine. Existing non-quarter-minute rest values display unchanged until picker confirmation. Browser, CI, deployment and device verification pending; wheel, overlay placement, motion interruption and narrow ranges require runtime acceptance.


## Build 174
Preserve imported one-sided rep targets and their copies; validate edited ranges and reversed bounds at the actual fields. Add set copies range or fixed target fallback and clears stale footer feedback. Six isolated predicate checks passed; browser verification pending.


## Build 175
Compact set and weight fields aligned with range fields; preserve touch targets. Normal and warm-up selections propagate from the selected set onward; new sets inherit type. Remove More fields menu without deleting stored distance or duration.


## Build 176
Add persistent Profile theme selector and Obsidian default. Resolve existing dark rules through selected appearance. JavaScript syntax checked; browser verification pending.


## Build 177
Remove unused legacy menu selectors and helper, consolidate four resolved dark root blocks, reconcile active design and architecture notes. Syntax and static removal checks passed; full browser and deployment verification pending.


## Build 178
Refine routine motion without replacing custom choreography. Syntax checked; browser and deployment verification pending.


## Build 179
Fix premature source-card reveal and potential final-frame geometry snap during reverse paper morph. Syntax checked; runtime verification pending.


## Build 180
Stabilize exercise title text during reverse morph. Syntax checked; visual acceptance pending.

## Build 181 — Progress redesign candidate
Six cards and interactive rounded bars; retained Reps and Time selectors, period aggregation, shared surfaces and theme tokens. Added analytics regression tests. Browser, CI and physical acceptance pending. Isolated branch only; no deployment. Existing baseline static tests contain stale Build 161 expectations and are not weakened here.

Build 181 follow-up: strength trend and muscle distribution SVG marks, reduced-motion detail reveal, storage refresh, and dedicated two-engine ten-profile Progress regression. Corrected selected stale static expectations; remaining failures require review. Browser workflow runs even if static tests fail, without suppressing job failure.

## Build 182 — FORM monochrome Progress
Approved hierarchy and monochrome charts, labeled muscle bars, comparable strength change, readable duration, shared card disclosure, and updated browser assertions. Main release authorized by user. CI and Pages acceptance pending; inherited Build 181 regression failures remain outstanding.

## Build 183 — Studio semantic chart colors
Shared root analytics color tokens with Studio light/dark variants and monochromatic Obsidian overrides. Existing chart values, geometry and motion retained. Added theme-switch browser coverage. CI and physical acceptance pending.

## Build 184 — Apple-inspired Studio default
Light (Studio) is the initial theme for new or unset preferences; explicit saved choices remain intact. Studio uses Apple-inspired blue, purple, orange, indigo and cyan analytics tokens with dark appearance variants. Shared primary actions use contrast-adjusted blue; Obsidian retains neutral primary and analytics tokens and its existing workout accent. Geometry, storage schema and motion are unchanged. Browser, deployment and physical acceptance pending.

## Build 185 — Distinct Progress semantic colors
Studio Light: volume #007AFF, strength #AF52DE, consistency #FF9500, muscle distribution #FF2D55, records #34C759, training time #32ADE6. Studio Dark uses corresponding appearance-adjusted colors. Existing neutral surfaces, typography, Obsidian overrides, analytics and motion remain unchanged. Browser and deployment acceptance pending.

## Build 186 — Training volume card
Add a metric-aware total label, data-derived chart scale and subtle gridlines, rounded marks and semantic comparison colors in Studio. Retain real history, keyboard selection, existing FORM Motion, selectors, shared surfaces and Duo calibration. No new detail destination or decorative chevron. Browser and deployment acceptance pending.

## Build 187 — Final Progress refinement
Compact native period selector, inline accessible chart selection, weekly workout and active-day counts, comparable strength estimate, top-five muscle groups, latest historical record and duration chart with session detail. Retain existing calibrated layout, shared surfaces, theme tokens and motion. Native select is used instead of a custom anchored menu; muscle expansion lists groups rather than exercise breakdown. Runtime and deployment acceptance pending.

## Build 188 — Training chart color correction
Default bars use the shared analytics-volume token in Studio and Obsidian. Only nonselected bars dim when a selection exists. Existing focus, selection, motion and geometry retained. Browser acceptance pending.

## Build 189
Training period uses the existing paper-mini-menu surface; Progress expansion panels use shared motion clip/content structure to prevent collapsed numeric detail leakage. Browser validation pending.

## Build 190 — Progress measurements
Use shared card inset and spacing, stretch paired grid items to their row height, remove obsolete hero minimum height, and constrain card contents to available width. Narrow content uses the existing 340 CSS px threshold as a container query. Retain shared expansion timing and animate spacing compensation. Hardware/layout profiles unchanged. Expanded cards can increase their paired row height. Browser and physical acceptance pending.

## Build 191 — Compact Workouts
Use compact shared inset, related spacing, full inner-height Start surface with radius derived from card radius minus compact inset, and bottom chevron centered where available without overlapping Start. Preserve 44 px targets, stored titles and Digital Paper motion. Page headlines retain natural capitalization. Existing disabled Start remains disabled; no workout engine changes. Browser and physical acceptance pending.

## Build 192 — Static Workouts reset
Remove routine editor morph, sibling movement, note disclosure, row and menu animations. Preserve immediate modal geometry, reserve/release, focus, save and draft behavior. Scope static CSS to routine grid and paper; shared navigation and Progress motion remain. JavaScript syntax checked; browser, CI and physical acceptance pending.

## Build 193 — Motion 01
Measured routine-to-paper entry uses shared extended/standard motion, staged body opacity and measured Start transform. Collapse, editing, menus and rows remain static. Entry cancels on collapse, edit or geometry change; reduced motion uses immediate state. Start transform is an approximation during changing parent bounds, pending browser acceptance. Existing Start remains disabled. Syntax checked; CI, deployment and physical acceptance pending.

## Build 194 — Motion 02
Paper exit uses a dedicated shared 300ms role, measured released card bounds, early body fade, measured approximate Start return and background filter restoration. Source card hidden until exit completes; focus restored by existing close handler. Geometry interruption cancels exit. Other Workouts interactions remain static. Syntax checked; browser, CI, deployment and physical acceptance pending.

## Build 195 — Compact routine preview
Routine cards use compact inset, upper-right 44px chevron, 4px metadata spacing, 8px section spacing and full-width large Start. Inline read-only set chips show stored kg and reps/ranges; Edit routine opens existing Digital Paper. Existing disabled Start behavior retained. Hardware unchanged. Shared WAAPI motion for preview height and opacity. Browser and physical acceptance pending.

## Build 196 — Explicit routine editing
Expanded inline previews expose a bare pencil in the header with the shared 44px target; collapsed cards hide it. Pencil opens Digital Paper directly in edit mode. Save rebuilds the expanded preview and restores pencil focus; direct-edit cancel closes without saving. Expanded IDs are transient UI state, and scroll position is restored on close. No hardware or storage schema changes. Syntax checked; browser and physical acceptance pending.

## Build 197 — Routine expansion icon repair
Register missing chevron-up in shared icon catalog; previous expansion threw before revealing preview. Verify catalog contains routine icons and scripts parse. No geometry or storage changes. Browser acceptance pending.

## Build 198
Fresh active workout engine and initial UI integration. Existing dataset keys and geometry retained. Browser and deployment acceptance pending; rest controls and add-exercise initial implementation are not final visual acceptance.


## Build 199 — Training and routine performance

Training offers six metrics and calendar period comparisons. Expanded routines show session-specific Volume, Reps and Duration using stable routine IDs, with selectable date ranges. Unlinked historical sessions are not attributed by title. Header blur is deferred. Browser and deployment acceptance remain pending.

## Build 200
Extract Training card UI, repair icon and selection-track initialization, use shared surfaces and animate comparison widths. Browser verification pending.

## Build 201
Compact Training card with comparison above metric grid, shared selection fill and reduced spacing. Browser acceptance pending.

## Build 202 — Training refinement
Use shared Card title, Secondary, Large title and Caption roles; 60px minimum adaptive metric cells with shared 8px padding, 4px internal/row gap, 8px column gap and 12px section gap. Three columns when content width reaches 520px; otherwise two. Shared comparison grid aligns labels, 10px bars and values. Retain all six percentage comparisons, semantic icons, calendar controls, real analytics, history disclosure, existing motion and hardware calibration. Remove redundant visible comparison heading and checkmark; retain hidden legacy chart targets for compatibility. Browser and physical acceptance pending.

## Build 203 — Training rebuild
Replace the Training card markup, renderer and local styles; remove hidden legacy controls and chart targets. Keep read-only period analytics, selected metric persistence, shared surface and motion, semantic colors, six percentage comparisons and calibrated shell. Visible calendar controls and aligned bars precede the adaptive metric grid; history uses a Lucide disclosure and accessible chart selection. Runtime and physical acceptance pending.

## Build 204 — Restore global stylesheet
Restore the complete pre-rebuild shared stylesheet and retain the new Training component style section. Build 203 accidentally removed global root tokens, reset and shell rules during legacy selector cleanup. No data or hardware changes. Legacy inactive selectors retained to avoid collateral deletion; browser acceptance pending.

## Build 205 — Tappable Training metrics
Compact period select in card header, date navigation, trackless 8px comparison bars with matching semantic colors, subtle neutral SVG surfaces for every metric, selected semantic tint and outline (neutral Obsidian). Preserve actual period analytics, percentages, icon colors, history disclosure, shared motion and hardware. Browser acceptance pending.

## Build 206 — Training Intelligence
Selected metric identity and actual period change above two full-width, trackless comparison bars, 18 CSS px high with 9px ends; labels and values above each bar. Previous bar uses 22% semantic opacity; both scale against the larger actual total. Neutral metric selection surface with semantic outline and existing Obsidian override. Compact caption labels, date navigation and history retained. Shared typography, analytics, motion, hardware and storage unchanged. Browser acceptance pending.

## Build 207 — One-tap Training period selection
Replace header dropdown with full-width Week, Month, Year segmented control above date navigation. Shared SVG button track and sliding selection surface use FORM Motion selection; selected option exposes aria-pressed, resizing recalibrates the indicator, same-period taps retain date offset. Preserve existing period calculations, date navigation, data and Duo hardware. Browser acceptance pending.

## Build 208 — Compact Training selector
Centered borderless period control, 236 CSS px maximum width (three 76px options with 4px gaps), shared compact visible height and accessible target height, caption labels, gray sliding selection using the shared renderer and FORM Motion. Bare date navigation. Remove Training history disclosure and its renderer/styles from this card only; preserve workout history records and supplemental analytics. Browser acceptance pending.

## Build 209 — Routine performance
Replace existing inline routine chart with reusable FormRoutinePerformance renderer; shared FormProgress routineSeries and axisScale use stable routine IDs, real completed records, and existing metric calculations. Calendar range 1/3/6/12 months, labeled axes, actual time spacing, semantic Studio colors, compact gray selection surface and direct pointer/keyboard scrubbing. Shared extended entrance, standard metric/date transitions and paperExit collapse; reduced motion respected. No title-based attribution, data migration or hardware changes. Browser acceptance pending.

## Build 210 — Unified routine card
Retain 12px compact outer padding plus 1px outline, 44px header targets and 56px Start. Integrate performance without enclosing preview fill or inset; 12px major section spacing, separate value and unit, centered 248px gray selection. Mini exercises use shared SVG mini-card geometry (16px button radius token), 8px inset/gap, 4px internal gap, 24px set rows, shared secondary/caption/micro typography. One three-column grid centers timer group on Reps axis and preserves set types, weights, rep ranges and actual rest seconds. No storage or hardware changes; existing chart and motion retained. Browser acceptance pending.

## Build 211 — ExerciseDB adapter (partial integration)
Non-commercial free V1 API per https://oss.exercisedb.dev/docs; credit ExerciseDB / AscendAPI. No bulk asset copies, no external IDs written to training records. Ten conservative search candidates, NOT verified mappings: runtime accepts only one exact name/equipment match with official HTTPS media URL matching returned ID. Others remain placeholders. Shared lazy thumbnail, in-memory request deduplication, serialized requests, timeout, offline/error fallback, reduced-motion placeholder, visible attribution in expanded routine and active workout. DNS resolution and direct API fetch unavailable in implementation environment; live CORS and actual mapping counts unverified. Browser verification required. No data or hardware changes.

## Build 212 — Exercise media coverage and loading repair (partial)
Account for all 41 seed exercise IDs, with 36 conservative search candidates and 5 ambiguous variants intentionally unresolved. Candidate names are not verified provider mappings. Keep exact name/equipment and official CDN ID validation. Accept documented response envelope variants, attach image before load, avoid double lazy loading, distinguish unmatched, network and media errors. Direct API and CDN curl failed DNS resolution in implementation environment; web fetch also failed. No live external IDs or GIF rendering claimed. Add coverage and a manual CI live probe. Preserve records and geometry.

Diagnostic only: capture actual provider response envelopes and independently decode official example CDN media in Chromium and WebKit. No runtime change or build increment.

## Build 213 — ExerciseDB search parameter correction
Job 141433393249 confirmed HTTP 200 with empty data for q searches, and official example GIF decoded at 180x180 in Chromium and WebKit. Change search parameter to search, consistent with AscendAPI search conventions. Retain exact match and CDN validation. Add URL regression and require exact squat/shoulder-press GIF decoding in both engines. Corrected search and actual exercise mappings pending live verification; no external IDs guessed or persisted. No storage or geometry changes.

Standalone ExerciseDB diagnostic page exercise-test.html: known GIF, detail request, search parameter comparisons, catalog list and raw responses. No runtime build increment or user-data access. Browser acceptance pending.

Build 214 preparation: standalone paginated metadata probe, strict local matching, rate-aware sequential requests, cursor integrity checks and two-engine GIF decode for actual matched records. Runtime unchanged until verified. No data or calibration changes.

Build 214 diagnostic: use documented after parameter with nextCursor, retain duplicate/incomplete detection, cache-bust standalone script. Live validation pending.

## Build 214 — Verified static exercise media (partial coverage)
GitHub job 141435771081 retrieved 1500 catalog records and decoded exact matches for dumbbell fly, dumbbell bench press and cable pulldown in Chromium and WebKit. Ship only these three permanent mappings, no runtime search or catalog downloads. Preserve unmatched placeholders and reduced-motion behavior. Development-only probe now logs names and equipment for further review; no bulk media copies. Full quality job 141435771266 failed on ambiguous Workouts role locators across browser configurations; additional regression remediation pending. No storage or geometry changes.

## Build 215 — Expanded local exercise metadata
Provider identities and equipment sourced from catalog job 141437214847. 21 conservative equivalents including three previously browser-verified GIFs; remaining ambiguous or absent variants retain placeholders. New mapped images require live decode verification; browser test now checks all static mappings directly without downloading the catalog. Expose immutable list() records with local and provider identities, names and equipment for the future library. No workout record, storage or geometry changes. Broader browser regression failures remain open.

## Build 216 — Exercise Library
Enable Workouts > Exercise library, using existing shell and Workouts navigation selection. Authorized catalog fetched only when library opens, session-memory cache, progress reporting, cursor integrity, sequential rate-aware requests, search and target-muscle/equipment filtering, 30-row batches, shared lazy media and attribution. No catalog redistribution or workout data mutation. Provider-prefixed identities separate from legacy mappings. Add seated dumbbell shoulder press equivalent from actual provider logs; posture not specified in local title, chosen seated standard variant. Browser and full quality verification pending; scope ambiguous Workouts test locator to nav without weakening assertions. No geometry changes. Exercise selection and details deferred.

## Build 217 — Exercise details
Library rows open a responsive detail screen inside the same calibrated Workouts shell; return preserves search/filter/list scroll and focus. Native 180px source GIF, shared lazy media, actual target and secondary muscles, equipment and instructions from validated provider detail endpoint; session cache, retry and stale-result protection. No synthetic instructions or user-data writes. Replace failed Romanian deadlift media o6LqKKP with catalog-confirmed equivalent wQ2c4XD (decode pending). Build 215 job 141438460288 decoded 20/21 GIFs in each engine; remaining image failed both. Existing broader quality failures not resolved. Add detail tests and mocked browser scenarios for all ten configurations per engine; not yet executed. Remaining 19 legacy mappings not safely resolved; no new guesses. No hardware changes.

## Build 218 — Shared exercise picker
Routine editor and active workout open one nested calibrated modal picker with shared catalog cache, search, equipment/target muscle filters, lazy thumbnails, offline mapped records and explicit custom exercise fallback. Existing provider mappings reuse local IDs; new catalog selections use exercisedb: IDs and active engine carries identity through completion. No migration or change to existing records/hardware. Add identity regression tests; live and browser checks pending. Remaining legacy mapping review and pre-existing regression failures unresolved.

## Build 219 — Picker stabilization
Fix modal close/selection lifecycle: invalidate asynchronous loads synchronously, restore opener before selection callback, preserve the editor's new-field focus, cancel explicitly. Preserve filters on catalog arrival, reset filters on new picker sessions, share progress with concurrent catalog consumers, bound custom titles and contain picker overflow. Add concurrent-loader unit regression and browser picker selection/custom coverage. Build 218 CI log unavailable (404) at inspection; existing failures and remaining 19 mappings unresolved. No data migration or calibration changes. Tests added but execution not yet verified.

## Build 219 — regression repair pass
CI job 141442862064: 51/73 unit tests passed; 0/68 browser test nodes passed (includes parent suites). Correct two confirmed browser harness defects: await actual empty detail status rather than visibility, assert retry is hidden, and normalize whitespace around the exact Training comparison label. Runtime source and mappings unchanged. Routine Editor and stale static assertions remain unresolved; new CI pending.

## FORM Reborn — documentation preparation
Added protected design and architecture rebuild contracts. Existing measurements and historical requirements retained pending reconciliation; no runtime, data, calibration, build number or test changes. Baseline measurements and implementation verification remain pending.

## FORM Reborn — measurement ledger and capture harness
Reconciled explicit superseded design rules, extracted ten runtime layout configurations, and added isolated browser capture workflow. No runtime changes or new build number. Browser measurements and acceptance pending.

## Build 220 — first source reconstruction
Consolidate three modal fitting calculations with two retained policies, remove duplicate picker grid declaration, synchronize build metadata, add geometry regression coverage. Baseline 22/22 passed; full candidate CI and physical acceptance pending. No data migration.

## Build 221 — baseline comparison and refresh protection
Add automatic comparison against baseline run 46295504214 and prevent automatic reload during exercise selection. Update build metadata. Build 220 deployment passed, syntax passed, full quality and candidate comparison pending. No data or hardware changes.

## Build 222 — verification baseline repair
Local audit of Build 221: syntax passed; unit 53/76 (all 23 failures in reset.test.cjs); Chromium Progress 0/11 and Digital Paper 0/11. Causes: Progress test assumed the pre-Build-184 Obsidian default theme; Digital Paper test drove the "Manage routine" menu and paper-first entry removed in Builds 166/195; reset snapshot tests pinned `?v=161` assets and superseded markup. Fixed two real typography-rule violations (rail nav label and timer wheel used local numeric font sizes; now inherit Micro/Page headline roles, unchanged at default scale). Restored the contrast test against current `:root[data-appearance=dark]` tokens. Generalized asset-version pins, removed 14 snapshot tests of superseded builds, rewrote the Digital Paper browser test for the current preview → pencil → edit → save/cancel/concurrency flow, added shared tests/helpers.cjs (offline provider routing) and tools/bump-build.sh. Result: unit 62/62, Chromium Progress 11/11, Digital Paper 11/11, Exercise Library passing. WebKit is not installed in the implementation container; WebKit runs only in CI. No data or calibration changes.


## Build 223 — workout history
Enabled Workouts > Workout history (previously a disabled row). New src/workout-history.js owns pure session summaries (duration, volume, sets, reps, records against earlier sessions only, same Epley convention as Progress), month grouping, and two storage transactions: delete one unchanged workout (confirmation, stale-check, routines preserved) and save a recorded workout as a new routine (planned weight/reps/type copied, fresh UUID). History is a Workouts subpage in the existing shell (Workouts stays selected), compact cards with Duration/Volume/Sets, record count, expandable set detail with e1RM, workout count on the Workouts row. Removed stale "Layout preview" note. Verification: unit 67/67; Chromium history 12/12 across ten configurations plus transaction test. WebKit pending CI. No data migration or calibration changes.

## Build 224 — active workout completion
active-engine.js rewritten readably with unchanged transitions plus removeSet, removeExercise and restAdjust (±15 s, clamped, pause-aware); zero-second rest no longer starts a timer; added sets copy the previous set but never repeat warmup type. active-ui.js: set-type labels (W/F/D/A colors), previous-performance and planned-range placeholders, ticking an empty field records the previous performance then planned range start, decimal comma accepted, exercise notes shown, set/exercise removal with confirmation, rest countdown with ±15 s/Skip and an end-of-rest chime (Web Audio, vibration where supported), h:mm:ss elapsed clock, minimize (also Escape) with Resume on Workouts and the routine card, finish confirmation for incomplete sets, and a Workout complete summary (duration, volume, sets, reps, records, exercises). Fixed .active-check icon rule shrinking the shared circle surface to 16 px (pre-existing). Reload during a workout restores the session. Verification: unit 72/72; Chromium active-workout journey 11/11 (ten configurations plus recovery/edit/removal/discard). WebKit pending CI. Physical acceptance pending; iOS Safari may suppress audio when silent mode is on and does not support vibration.

## Build 225 — routine creation and personal exercise picker
Enabled the header + (New routine, previously disabled). It opens Digital Paper directly in edit mode on a draft; saveRoutine({create:true}) appends exactly once with created/updated timestamps and rejects identity collisions; Cancel writes nothing; routine management is hidden until the routine exists. Name field focuses on create and shows its label as placeholder (empty seamless title was invisible). Exercises added in the editor now start with one normal set and 90 s rest instead of zero sets. Saved routines scroll into view. The header + received pointer-events above the glass scroll overlay (it was unreachable). Exercise picker: "Your exercises" section first, built from the user's routines and recorded workouts (identity preserved, session count and last date, works offline), title-cased provider names, a readable offline message instead of "Failed to fetch", compact footer actions and an unclipped footer (Add custom exercise was hidden behind a 35% max-height scroller). Verification: unit 73/73; Chromium Digital Paper 13/13, active workout 12/12, history 12/12, Progress 11/11, Exercise Library 11/11. WebKit pending CI.

## Build 226 — data backup and recovery
Profile > Data & backup: dataset summary, storage persistence status (navigator.storage.persist requested; no prompt), Export backup (versioned form-backup JSON with training data, name and theme; share sheet on mobile where file sharing is supported, otherwise download), Restore from backup (accepts FORM backups or a bare {workouts, routines} dataset, validates with the existing validator, strips any in-progress session, refuses while a workout is in progress, confirms counts) and Undo last restore (the replaced dataset is kept under form.backup.previous.v1 and put back byte-for-byte). Restores write the active dataset key under the existing lock; no existing key or schema changes. Verification: unit 75/75; Chromium data/backup 12/12 (ten configurations plus export → restore → invalid file → undo). WebKit pending CI. Limitation: on iOS, a Home Screen web app and Safari keep separate storage; backups are the way to move data between them.

## Build 227 — offline launch and catalog messages
Added sw.js (registered by update.js on HTTPS/localhost): network-first page with 5 s timeout and cached fallback, cache-first for build-versioned assets (?v=N, so a new build never serves stale code), network-first with fallback for icons/manifest, and no interception of version.json, sw.js or any cross-origin request (exercise provider unaffected). Install precaches the page and every same-origin file it references; activation prunes older builds. Exercise Library: readable offline message instead of "Failed to fetch", empty list card hidden, provider names title-cased (identities unchanged). Added tests/shell.test.cjs for the current page/navigation structure and build/asset agreement. Verification: unit 79/79; Chromium offline launch (online visit → offline reload → Workouts → Start) passed; Exercise Library 11/11. WebKit service-worker behavior pending CI; iOS Home Screen offline launch requires physical verification.

## Completion pass record (Builds 222–227)
Measured layout check: Build 227 baseline rectangles (headline, navigation, Progress cards, routine grid/Start/pencil, editor, active workout) compared with a fresh Build 221 capture in all ten configurations: 11/11 within 1 CSS px (Chromium). Final local results: unit 79/79; Chromium browser suites Digital Paper 13/13, Progress 11/11, Exercise Library 11/11, History 12/12, Active workout 12/12, Data & backup 12/12, Offline 1/1, baseline capture 11/11.
Not verified here: WebKit (not installed in the implementation container; runs in CI), live ExerciseDB access (no network to the provider from the container), GitHub Pages deployment of these builds, and physical Duo/iOS acceptance (audio chime in silent mode, Home Screen offline launch, share-sheet export).
Known limitations / open items: weights are kg only (no lb preference); viewport zoom remains disabled per the approved Build 125 decision pending production accessibility review; no import from Hevy CSV (FORM/bare dataset JSON only); routines are not automatically updated from performed values; demo/personal dataset modes and keys are unchanged.
## CI repair after first push (test-only, no build change)
First CI run of Build 227 (quality 46576818970, baseline 46576819014; Pages deployment succeeded): unit 79/79; browser 132/144. WebKit passed active workout, data & backup, history, Progress and Digital Paper in all ten configurations. Remaining failures: (1) WebKit exercise library (pre-existing since Build 216): mocked catalog responses lacked Access-Control-Allow-Origin, which WebKit enforces; header added. (2) WebKit offline launch: Playwright cannot emulate offline navigation through a service worker in WebKit; the test now stops the fixture server instead (a genuine outage). (3) Layout baseline: the pinned Build 219 reference was captured on 2026-11-29 and Training/Consistency content depends on the current date relative to the fixture's November workouts; untouched Build 221 captured on 2026-12-01 differs from the reference identically (FP Training card 600 vs 528, UL Consistency 200 vs 244). The baseline test now fixes the browser clock at the reference capture time; with it, the current build reproduces those reference heights exactly.

## Build 228 — honest catalog unavailability message; WebKit library test repair
CI diagnostics (run for 641135e) showed the WebKit exercise-library test never intercepted the catalog: the real ExerciseDB API answered and then rate-limited (HTTP 429 without CORS headers, reported by the browser as a CORS/network failure). The test now routes the catalog with a regular expression and blocks service workers in its context. Because a rate-limited or failing provider is indistinguishable from offline in the browser, the library and picker now say the catalog is "unavailable right now" instead of claiming the device is offline. Note: loading the full live catalog (1500 records, 100 per request) can hit the provider's free-tier rate limit; the app reports it and your own exercises remain available in the picker.

CI for Build 228 (quality 46579487690, baseline 46579487785, Pages 46579485480): all green. Unit 79/79; browser 144/144 — every suite in Chromium and WebKit across all ten configurations; layout baseline within 1 CSS px of the protected Build 219 reference in both engines. Physical device acceptance remains pending.


## Build 229 — settings: units, workout preferences, About
src/preferences.js owns form.preferences.v1 (existing key; name preserved): unit kg|lb, default rest (Off–5:00), rest alert, keep screen on; validated writes, formprefs event, cross-tab sync. Records stay in kilograms — conversion only at display and entry (lb rounds to 0.1 and round-trips). Applied to routine previews, Digital Paper ("Default" now means the Profile unit; per-exercise kg/lb pins from Build 173 still win), active workout columns/previous/placeholders/inputs, summary, history detail, Progress strength/records, Training volume and routine performance charts (volume converted once at valueFor). Default rest applies to newly added exercises in the editor and active workout; rest alert gates the chime/vibration; keep screen on uses the Screen Wake Lock API while a workout is open. New Profile pages Units, Rest timer and About (version, platform, on-device data, no account/analytics, Apple Watch not available as a web app, privacy, credits). New shared switch control (51×31, records green). Verification: unit 81/81; Chromium settings 12/12 (ten configurations + 100 lb entry stored as 45.359237 kg, redisplayed as 100, 500 lb summary volume), Digital Paper 13/13, Progress 11/11, active workout 12/12, history 12/12.

## Build 230 — Today overview on the home (Progress) page
New first card "Today" (src/today.js, full-width grid area above Training): in-progress workout with set count and Resume; otherwise the suggested routine — a routine whose title names today's weekday ("Tuesday Legs") is marked Scheduled today, else the routine performed least recently — with exercise count, last-done date and a Start button; first-use state (no routines) with Create a routine. Last workout row (relative day, duration, volume) opens History. All values derive from recorded data. Intentional layout change: Progress cards below move down by the Today card height; the layout gate reference is re-pinned after CI capture (see next entry). Verification: unit 83/83; Chromium Progress 11/11 (7 dashboard cards), active workout 13/13 including Today start → minimize → resume → discard → history.

Build 230 CI: quality 46586919067 green (unit 83/83, browser all suites both engines). Layout gate 46586920265 failed only on Progress #performance-card y (expected Today-card shift) but stopped at the first mismatch per configuration, so later screens were not captured.

## Build 231 — active workout completeness and complete-capture layout gate
Active workout: exercise options menu (Move up, Move down, Replace exercise — refused while the exercise has completed sets, clears planned load — and Remove); set menu on the set number (Normal, Warm-up, Drop set, Failure, Remove set); timed and distance exercises (detected from planned or previous sets, e.g. Dead Hang) record seconds or meters instead of reps; Repeat from History starts a session from a recorded workout (keeps routine link, copies performed values, nothing completed). Shared anchored menu with Escape/outside dismissal that does not close the workout. Engine actions setType, moveExercise, replaceExercise, start {fromWorkout}, complete/edit with duration/distance. Layout gate now captures every screen then reports all mismatches per configuration, so a run always produces a complete artifact. Local: current build equals Build 230 layout (11/11 Chromium). Verification: unit 84/84; Chromium active workout 14/14 (adds menus/timed/repeat journey).

## Build 232 — workout history corrections
History detail adds Edit (name, start time, duration in minutes, every set's weight in the display unit and reps or seconds, set removal) and Repeat. updateWorkout replaces exactly one unchanged workout (stale check), keeps id and routine link, renumbers, drops empty exercises, stamps updated_at, and rejects empty names, negative/invalid numbers, durations over 24 h or under 0, and workouts left without sets (delete instead). Progress, records and the Today card recalculate from the corrected record. Verification: unit 85/85; Chromium history 13/13 (adds edit → save → invalid duration rejected → cancel).

## Layout reference re-pinned (Build 232)
Complete-capture gate run 46587705421 against the Build 219 reference: in all ten configurations and both engines the only differences were Progress #performance-card y and #streak-card y (the intentional Today card above them); headline, navigation, scroll region, Workouts grid/Start, routine preview/pencil, Digital Paper and Active Workout matched within 1 CSS px. The workflow now downloads the Build 232 artifact from that run as the protected reference (same fixed clock, 2026-11-29T18:31:20Z). Quality 46587705412 green.

## Build 233 — routine exercise order and replacement
Digital Paper edit mode adds a More mini-menu per exercise (Move up, Move down, Replace exercise via the shared picker) using the existing anchored menu; changes stay in the draft until Save. Replacement keeps the planned sets. Verification: Chromium Digital Paper 14/14.

## Build 234 — routine archive
Routine details management adds Archive routine / Restore from archive (manageRoutine archive|unarchive sets or removes an optional `archived: true` on the routine; history untouched; existing validator accepts it; no migration). Archived routines are hidden from the routine grid behind a "Show archived routines (n)" control, shown with an Archived tag at reduced emphasis when expanded, and excluded from the Today suggestion. Fixed pre-existing preview text for open-ended rep ranges ("8——" → "8+"). Scheduling remains title-based (a weekday in the routine name); no explicit schedule field exists in the specification. Verification: Chromium Digital Paper 15/15.

## Build 235 — accessibility and performance evaluation
axe-core 4.10.2 (dev-only, not shipped) over 16 screens in Light and Dark (Progress, Workouts, routine preview, Digital Paper, History, Exercise Library, Active Workout and its menu, picker, Profile, Units, Rest timer, Data, About, Theme, Username): no contrast, name, role or label violations after fixes. Fixed: exercise thumbnails exposed aria-label without a role (now role=img); Workouts heading order (visually hidden "Routines" h2 before routine h3 titles). Remaining by design: meta-viewport disables zoom (approved Build 125 calibration decision; DESIGN.md requires a production reassessment — left for the owner's decision). Performance (Chromium, 4× CPU throttle, local server): first contentful paint 172 ms, DOMContentLoaded 675 ms, 31 same-origin files, 454 KB uncompressed (GitHub Pages serves gzip); routine expand ≈100 ms, workout start ≈300 ms to next frame. Physical device performance not measured.

CI for Build 235 (quality 46646853984, layout 46646854028, media probe 46646853869, Pages 46646851119): unit 85/85; browser 178/178 — Digital Paper, Progress, Exercise Library, History, Active Workout, Data & backup, Offline and Settings in Chromium and WebKit across all ten configurations; layout gate within 1 CSS px of the Build 232 reference in both engines. Builds 233–234 also fully green. Continuation: no open defects known; remaining items are owner decisions (viewport zoom, switch control approval) and physical-device acceptance listed in README.

## Build 236 — Progress redesign
Owner-approved redesign (canvas direction A with B's merged Start and C's calendar). Removed the Training card (period/metric selectors, comparison bars, six tiles), the separate Consistency, Muscle distribution, Personal records and Training time cards, src/training-card.js and their CSS. Today card gains a rolling "Last 7 days" section (count vs the 7 days before, day strip, Volume/Sets/Time tiles). New cards: Strength movers (6-week first→latest est. 1RM), Consistency calendar (5 Monday-first weeks, 28-day active count), Training split (28-day working sets by muscle group). New pure analytics FormProgress.rolling/movers/calendar with unit tests. Progress browser suite rewritten for the new cards; layout gate Progress selectors now #today-card, #progress-strength, #progress-calendar (reference must be re-pinned from this build's capture). Records are no longer surfaced on Progress (still shown per workout in History). Verification (local): unit 89/89; Chromium browser 89/89 across all ten configurations. WebKit is not installed in the build environment — WebKit and the layout gate are verified by CI.

## Layout reference re-pinned (Build 236)
Layout gate run 47023336762: in all ten configurations and both engines the only differences were the intentional Progress selector change (#today-card, #progress-strength, #progress-calendar replace #performance-card, #streak-card); Workouts, routine preview, Digital Paper and Active Workout captures matched the Build 232 reference within 1 CSS px. The workflow now uses that run's capture as the protected reference. Quality 47023336831 green (unit and browser suites in Chromium and WebKit, all ten configurations); Pages 47023334247 deployed.

## Build 237 — Workouts, History and Profile polish
Owner-approved polish from the canvas. Workouts: compact routine cards with last-done date, round Start (filled for today's suggested routine, which also gets a Today tag), library/history tiles, full-width secondary Start empty workout. History: summary tiles, Monday-first week groups with count and time (FormWorkoutHistory.groupByWeek), one-line workout rows with readable record color. Profile: header card with name/avatar and workout count, captioned Training/App/Info groups, build shown in About. Subpage back actions are plain links. Fixes: records and completed-set green text failed contrast on light surfaces (new --success-ink); the empty-workout surface was clipped by an over-broad icon size rule. Mockup deviation: routines remain separate cards (not one grouped list) because each expands into its preview and editor. Tests: history count text now "n workouts"; Workouts reset assertions updated for the secondary button. Verification (local): unit 89/89; Chromium browser 89/89 across all ten configurations; WebKit and layout gate by CI (Workouts captures are expected to move: the layout reference will be re-pinned after review).

## Layout reference re-pinned (Build 237)
Layout gate run 47027778766: the only differences in all ten configurations and both engines were the intentional Workouts changes (#routine-grid height and the round .routine-start position/size; routine preview pencil y in landscape profiles). Progress, Digital Paper and Active Workout captures matched the Build 236 reference within 1 CSS px. Quality 47027778637 green in Chromium and WebKit; Pages 47027776010 deployed.

## Build 238 — production release
Removed the headline build/profile marker, the Diagnostics page and Profile row, src/diagnostics.js, the #overlay guide layer and their CSS; tools/bump-build.sh no longer rewrites a headline label. About shows the build. Release manifest series unchanged (update polling compatibility). Tests updated: shell page list and build marker checks, reset checks for the removed label/overlay. Verification (local): unit 89/89; Chromium browser 89/89 across all ten configurations; WebKit and layout gate by CI. Open owner decision: viewport zoom (disabled since Build 125).

## Build 239 — rest timer bar
Owner-approved redesign of the Active Workout rest timer: resting shows the next set, a large countdown, a draining progress bar and −15s/+15s/Skip (Skip primary) with Pause as a circular icon; paused greys the clock and bar and offers a primary Resume; ready collapses to a single line. Adds the Lucide pause icon. Active workout browser suite asserts resting/paused states, the next-set label and the draining bar. Verification (local): unit 89/89; Chromium browser 89/89 across all ten configurations; WebKit and layout gate by CI.

## FORM Definitive Edition beside the app (next/, build 1000)
Built files of the new app, from `form/` on branch `form-definitive` (f673247), added in `next/` with approval so it can be tried on the device. Build 239 is unchanged and still served at the site root. Both use the same storage keys, so in one browser they share the log. Verified by automated tests only; not yet accepted on a physical Duo. Do not edit `next/` by hand. Remove the folder to withdraw it.
