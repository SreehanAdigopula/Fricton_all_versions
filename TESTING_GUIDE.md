# Friction Final Release Testing Guide

## Purpose And Release Rule

This guide validates the complete Friction app, including its companion workspace. It does not claim that software can be proven to contain zero bugs. A release receives `GO` only when there are no known core defects involving crashes, security, data loss, timer/session logic, incorrect adaptive values, persistence, or the critical workflow on a supported browser.

Test both System Builder entry points, the provider handoffs, and all 80 supported pet illustrations on the same preview build.

## Evidence And Result Format

For every numbered test, record `PASS`, `FAIL`, `BLOCKED`, or `NOT RUN`; browser/device; date; tester; build SHA; evidence; and defect ID when applicable. A screenshot alone is not enough for state tests: include the visible result and saved-state assertion. Playwright automatically retains screenshots, video, and traces for failures.

Severity definitions:

- `P0`: security compromise, destructive data loss, or app cannot load. Release blocker.
- `P1`: broken Focus flow, wrong timer/counter/adaptive/pet value, persistence failure, or critical browser failure. Release blocker.
- `P2`: substantial usability, accessibility, media fallback, or responsive problem with a workaround. Record before release decision.
- `P3`: minor copy, spacing, or cosmetic issue. Record for cleanup.

### Result Ledger

Mark exactly one result for each case after following its prerequisites, steps, expected result, and evidence requirement below.

| Case | PASS | FAIL | BLOCKED | NOT RUN | Browser/device | Evidence | Defect ID |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FR-001 | [ ] | [ ] | [ ] | [ ] |  |  |  |
| FR-002 | [ ] | [ ] | [ ] | [ ] |  |  |  |
| FR-003 | [ ] | [ ] | [ ] | [ ] |  |  |  |
| FR-004 | [ ] | [ ] | [ ] | [ ] |  |  |  |
| FR-010 | [ ] | [ ] | [ ] | [ ] |  |  |  |
| FR-011 | [ ] | [ ] | [ ] | [ ] |  |  |  |
| FR-012 | [ ] | [ ] | [ ] | [ ] |  |  |  |
| FR-013 | [ ] | [ ] | [ ] | [ ] |  |  |  |
| FR-014 | [ ] | [ ] | [ ] | [ ] |  |  |  |
| FR-015 | [ ] | [ ] | [ ] | [ ] |  |  |  |
| FR-020 | [ ] | [ ] | [ ] | [ ] |  |  |  |
| FR-021 | [ ] | [ ] | [ ] | [ ] |  |  |  |
| FR-030 | [ ] | [ ] | [ ] | [ ] |  |  |  |
| FR-040 | [ ] | [ ] | [ ] | [ ] |  |  |  |
| FR-050 | [ ] | [ ] | [ ] | [ ] |  |  |  |
| FR-051 | [ ] | [ ] | [ ] | [ ] |  |  |  |
| FR-052 | [ ] | [ ] | [ ] | [ ] |  |  |  |
| FR-060 | [ ] | [ ] | [ ] | [ ] |  |  |  |
| FR-070 | [ ] | [ ] | [ ] | [ ] |  |  |  |
| FR-071 | [ ] | [ ] | [ ] | [ ] |  |  |  |
| FR-080 | [ ] | [ ] | [ ] | [ ] |  |  |  |
| FR-090 | [ ] | [ ] | [ ] | [ ] |  |  |  |
| FR-091 | [ ] | [ ] | [ ] | [ ] |  |  |  |

## Test Environment

1. Record `git rev-parse HEAD`, `git status --short`, Node/npm versions, operating system, browser versions, local URL, and production URL.
2. Run tests only on the isolated `127.0.0.1:4173` server or fresh browser profiles. Never clear the user’s normal Friction browser storage.
3. Install once with `npm install` and `npx playwright install chromium firefox webkit`.
4. Run `npm run test:static`, `npm run test:core`, `npm run test:security`, `npm run test:browsers`, `npm run test:live`, then `npm run test:release`.
5. Repeat the manual critical path in current Chrome, Edge, Firefox, Safari, and Comet. Test laptop, tablet, and phone sizes or physical devices where available.

## Automated Release Cases

### FR-001 Startup And Routes — P1

- Preconditions: fresh browser context with no `friction-v1-state`.
- Steps: load `/`, `/index.html`, and `/friction_html.html`; inspect assets and console; use Home, Focus, Pet, and Settings; refresh each view.
- Expected: Friction opens without login, Home is initially active, every asset loads, navigation and refresh preserve a valid view, and no uncaught error appears.
- Evidence: route status list, DOM assertions, console log, screenshot at desktop and phone widths.

### FR-002 System Builder Access — P1

- Steps: open from primary navigation and the Focus panel using pointer and keyboard. Load System Builder directly and from the legacy `#motivation` bookmark, reload, and return to Focus.
- Expected: System Builder opens under the primary tabs in the same document. An unfinished draft survives a tab switch. The legacy bookmark opens the integrated tab.

### FR-003 System Builder Lifecycle — P1

- Steps: build a two-chapter reading plan through all six steps, including test inputs for required fields and bounds. Exercise Back, Close, autocorrect, create, edit, reload, all three modes, checklist, milestone, recovery plan, completed and missed check-ins, review, and deletion cancellation and confirmation.
- Expected: missing data keeps the user in the right step. Edits and check-ins persist, canceled deletion keeps the plan, and confirmed deletion removes it. Changes in a storage-denied browser are described as temporary.
- Start both chapters from System Builder. Keep the first completion and verify the plan stays In progress. Keep the second and verify Completed, the popup’s Review System link, and one dated completion entry. Repeat with manual checkoffs, a legacy finished checklist, a pending write retry, and competing reviews in two tabs. Reopen a completed plan and verify only the selected action reopens. Verify the Failed filter and preserved check-ins after reload.

### FR-004 Pet Stress And Downgrades — P1

- Steps: reach the penalty threshold from a kept session at Full Potential, then repeat through Evolved, Adult, Teen, and Baby. Repeat the threshold in a stressed form. Repeat with a deleted session. Keep a clean completion to check recovery.
- Expected: advanced forms drop directly, the lower forms go through stress first, and the ladder stops at stressed Baby. Deleted sessions leave the pet unchanged.

### FR-010 Timer Lifecycle — P1

- Steps: start at 30:00; observe at least one tick; try starting again; navigate between tabs; reload; seed a deadline in the past; complete and fail from running and awaiting-result states.
- Expected: one timer runs, reload uses the saved deadline, and expiry shows 0:00 and Awaiting Result. An early exit first asks whether to end the run, then asks whether to save an Ended early entry. Both choices preserve the starting stats, streak, and pet progress. System and To-Do sessions can still be completed when their action is done.

### FR-011 Session Controls And Counters — P1

- Steps: attempt every outcome while idle; start; add a distraction; take a break; wait; refresh; resume; complete; repeat with fail.
- Expected: outcome controls are disabled while idle; Break pauses the timer and supported study audio, increments once, survives refresh, and becomes Resume; Resume continues without adding another break; running counters match actions exactly; weekly and lifetime totals increment once; a mixed completion is not a clean streak; double submission is impossible.

### FR-012 Threshold Penalties — P1

- Steps: run sessions with three distractions, three breaks, and two consecutive failures.
- Expected: third distraction sets the next session to 10 minutes. Three distinct pause/resume breaks subtract one five-minute step. Each failed result changes duration by no more than one adaptive step. Duration stays between 10 and 50 minutes.

### FR-013 Clean Streak Bonus — P1

- Steps: complete three clean sessions, then two more sessions.
- Expected: the third clean completion grants up to five minutes, capped at 50 minutes. If a bonus is granted, `cleanStreakBonusSessionsLeft` goes from 2 to 1 to 0. The duration returns to baseline when no penalties are applied. Displayed and saved recommendations match.

### FR-014 Adaptive Coach — P1

- Test Learning Mode, Recovery Mode, Distraction Reset, Energy Saver, Deep Work Stretch, Steady Builder, and Gentle Restart using boundary-state fixtures.
- Expected: the selected mode, reason, tip, recommended minutes, timer duration, and persisted value agree; only the latest 12 adaptive events are retained.

### FR-015 Reset Week — P1

- Steps: open Reset Week with a stressed or downgraded pet and nonzero weekly stats. Try partial and lowercase confirmation, cancel, then enter RESET and reload.
- Expected: only exact confirmation commits. Weekly counters clear, an open session ends, and the highest saved pet level and growth progress return. Lifetime totals, session history, and parked thoughts persist.

### FR-020 Persistence And Corruption — P1

- Steps: save every main-app value; reload; seed missing, old, invalid, oversized, negative, and hostile state values.
- Expected: valid values survive exactly; invalid fields fall back or clamp; the app never crashes; hostile strings never become executable markup.

### FR-021 Local Data Reset — P0

- Steps: create progress and an unrelated local-storage key; open reset; cancel; try `clear`, spaces, and `CLEAR`; confirm.
- Expected: cancel preserves everything; only exact `CLEAR` enables deletion; both `friction-v1-state` and `friction-system-builder-v1` are removed; unrelated origin data remains; clean defaults load.

### FR-030 Pet Progress And Stress — P1

- Steps: Decode both forms at levels 1–3 and the normal forms at levels 4–5 for every species. Check weekly growth at five and ten completions and the clean-session and day milestones for Evolved and Full Potential. Keep a clean completion to check recovery, then reset the week.
- Expected: All 80 supported forms render. Milestone growth happens once per level. A clean completion recovers a stressed pet. It reduces accumulated stress by three distractions and one failure for a pet in its normal form. Reset Week restores the highest saved level and its growth.

### FR-040 Thought Parking — P1

- Steps: submit empty, spaced, duplicate, 160-character, overlong, and hostile strings; add six unique items; reload; dismiss; clear.
- Expected: empty input is ignored; text is trimmed and bounded; only five newest unique items remain; values persist; dismiss/clear are exact; no HTML executes.

### FR-050 Built-In Study Audio — P1

- Steps: select all eight Nature, Noise, and Handpan presets. Play, pause, switch, set volume to zero, reload the study box, take a Focus break, and resume. Restore a retired track selection. Open an original YouTube pick from the credited list.
- Expected: all presets play locally, switching replaces the previous sound, volume zero is silent, and breaks pause and resume local sound. Retired tracks map to a preset in their collection. YouTube picks open separately and leave the timer running.

### FR-051 Study Link Validation — P1

- Steps: save a shareable Spotify playlist and a public YouTube Music video and playlist. Try nonmusic and mixed playlists, a private or missing item, an auto-mix, more than 100 items, invalid schemes and hosts, Spotify non-playlist entities, and a provider outage. Reopen a saved YouTube link and remove a saved source.
- Expected: Spotify loads its official embed and has an external fallback. YouTube links are checked on save and again before opening externally. Invalid or failed checks preserve the prior saved link. No YouTube player loads in Friction, and the timer keeps running.

### FR-052 Live Providers — P2

- Steps: load Spotify without mocks, confirm the provider player and external link, and record the playback available to the current browser and account. With a preview YouTube Data API key, check a confirmed public Music video and a nonmusic video, then open the checked link.
- Expected: Spotify's player loads. YouTube's live results match the Music category rules. Record sign-in, preview-only playback, missing credentials, and network failures separately from Friction defects.

### FR-060 Settings And Appearance — P2

- Steps: exercise eight themes, five shapes, every tint control path, hints, motion, and ten pet choices; reload after each category.
- Expected: selection persists, text remains readable, motion is off on a fresh profile, the lag warning is present, and the dot field stays behind interactive UI.

### FR-070 Responsive And Touch — P1

- Viewports: 320, 390, 768, 1024, and 1440 pixels wide at browser zoom 100%; repeat phone tests at 200% text zoom.
- Expected: no horizontal page overflow, overlap, clipping, lost controls, layout shift after dynamic text, or unusable touch targets; timer, counters, media, dialog, and playlist feedback remain visible.

### FR-071 Keyboard And Accessibility — P2

- Steps: complete the Focus flow using keyboard only; inspect focus order, labels, live messages, disabled controls, dialog naming/focus, heading structure, contrast, and reduced-motion behavior.
- Expected: no keyboard trap; focus is visible; fields have usable names; status changes are announced; critical controls meet 44px touch sizing; core text remains readable in every theme.

### FR-080 Offline And Denied Capabilities — P1

- Test time API failure, offline reload after assets are cached, blocked local storage, denied notifications, unavailable AudioContext, autoplay denial, YouTube check failures, and Spotify preview behavior.
- Expected: local clock fallback works; Focus remains usable; temporary-storage warning is accurate; failures are contained and explained without blank screens or uncaught errors.

### FR-090 Security And Deployment — P0

- Verify HTTPS; CSP; `nosniff`; frame denial; strict referrer policy; permissions policy; safe external-window settings; allowed frame domains; missing/private paths returning 404; and no secrets in source, responses, storage, logs, or test artifacts.
- Expected: only required resources are allowed; Friction cannot be framed; dangerous schemes and arbitrary domains are blocked; production serves the tested cache-busted files.

### FR-091 Content Consistency — P2

- Compare visible UI, README, App Rules, Policies, storage behavior, media validation, thresholds, and access to the companion workspace.
- Expected: documentation reflects the current routes, browser-local storage, request timing, provider limits, and accepted link types.

## Manual Browser Matrix

For Chrome, Edge, Firefox, Safari/WebKit, and Comet, record version and repeat: fresh load; navigate to Focus; open System Builder; play one built-in source; start a session; add one distraction and break; complete; reload and confirm values; park/dismiss a thought; change theme; inspect Pet; cancel reset. On one laptop, tablet, and phone layout, also check scrolling, touch, orientation, virtual-keyboard interaction, and media resizing.

## Final Report Template

The final `TEST_REPORT.md` must contain: date/time; tester; OS; source SHA and dirty files; local and production URLs; dependency/browser versions; command results; pass/fail/skip totals; per-browser matrix; confirmed fixes; open P0–P3 defects; provider limitations; screenshots/traces; security header results; and a clear `GO` or `NO-GO` decision. Any P0/P1 failure or unexplained skipped core test forces `NO-GO`.
