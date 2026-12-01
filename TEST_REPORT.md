# Friction test report

## November 30, 2026 rules and workflow review

- The local browser suite passed 78 cases. The Firefox runner failed at launch with “Could not find profile folder.” The live custom YouTube check was skipped because the local server has no API key. Live Spotify preview playback and the curated BBC Earth YouTube handoff passed.
- A separate regression reproduced a device notification constructor failure and verified that the timer reaches Awaiting Result, saves that state, and accepts a kept completion. The updated App Rules and Policies pages opened through the footer and fit at 320 pixels.
- Static release checks and all five YouTube validator unit tests passed. Chromium covered Focus, System Builder, Previous Sessions, pet growth, Parking Lot, settings, reset, and media. The suite also covered desktop, phone, tablet, and viewport smoke cases. [Local preview](http://127.0.0.1:4173/)

## November 29, 2026 interactive stress test

- **Fixed:** Editing a link during a pending YouTube check frees the Save button, and moving between in-app tabs keeps the draft. Choosing a built-in track prevents a late check result from taking over.
- **Fixed:** System Builder sends the action displayed in the tab where the user clicks. If another tab archives or deletes the plan, the stale action is blocked.
- **Fixed:** When another tab pauses or resumes a Focus session, generated audio pauses and resumes in the original tab if that tab was already playing the same sound. The Focus-only spacebar shortcut stays inactive in System Builder.
- **Stress cases passed:** Two competing reviews saved one session result. A long pasted reference fit the Parking Lot at 320 pixels. Earlier tests for session review, resets, System History, and two-tab checklists also passed.
- **Browser matrix:** 69 cases passed and one skipped. Comet interrupted the initial navigation twice and timed out on a direct retry before its Focus flow could be checked. All five validator unit tests passed. Focus, pets, settings, Parking Lot, history, and System Builder were checked through the browser suite. Coverage included Chromium, Chrome, Edge, WebKit, phone and tablet emulation, and widths from 320 to 1440 pixels. Installed Firefox received a manual smoke check and opened Focus and System Builder.
- **Live services:** The public feedback form returned HTTP 200 and displayed its response field. Spotify preview and the curated YouTube handoff passed. Live custom YouTube validation was skipped because the local server has no API key.
- **Evidence:** Browser traces are under `/private/tmp/friction-user-stress-release`. [Local preview](http://127.0.0.1:4173/)

## November 29, 2026 System History and weekly reset release review

- **Local release matrix:** 63 browser cases passed, one live custom YouTube validation case skipped, and all five validator unit tests passed. The matrix covered Chromium, Chrome, Edge, WebKit, Comet, simulated phone and tablet layouts, and widths from 320 to 1440 pixels. Results and traces are under `/private/tmp/friction-system-history-verified`.
- **System Builder:** The two-chapter plan passed from creation through Focus and review. System History retains check-ins while marking a plan Completed or Failed, filtering after reload, and reopening. Two tabs completing different actions on the same system retained both changes.
- **Reset and pets:** Reset Week required exact `RESET` and preserved the committed lifetime totals, previous sessions, and parked thoughts. Tests restored Full Potential after demotion through the entire ladder and verified that partial growth carried through a weekly reset. All 80 supported pet illustrations decoded.
- **Persistence and security:** A parked thought survived a Settings change in another tab. A pending YouTube save could not repopulate cleared data. Tests passed for unsafe links, text rendering, private routes, and local security headers. `npm audit` reported zero advisories. Git and Vercel upload exclusions now cover local environment files.
- **Verification limits:** Playwright Firefox failed before reaching the app even with an explicit fresh profile. Installed Firefox in a private window reached System History and correctly enabled the weekly reset only after exact entry. The Spotify preview and curated YouTube handoff passed. A hosted environment and a configured API key are still needed to verify custom YouTube end to end, and deployment-level quota protection remains open.

Changes remain local for review. [Local preview](http://127.0.0.1:4173/)

## November 29, 2026 floating Focus, navigation, and media follow-up

- Verified the same Focus session on scroll, in the companion workspace, and after returning to Focus. Browser checks covered dragging, keyboard movement, distraction and break counts, resume, completion, failure after expiration, and clearing an open companion timer with Reset Local Data.
- Chromium passed 43 tests. The custom YouTube Data API check was skipped without a local key. Six additional browser and viewport smoke cases passed.
- The real Spotify Nature Sounds playlist started preview playback in the official embedded player. The curated BBC Earth Animal ASMR playlist opened from Nature and its first video played past two seconds on YouTube. Pasting that playlist into the custom form reached the local validator and returned `503 not_configured`. Signed-in Spotify playback and live YouTube Music-category validation remain unverified.
- The paused-session shortcut and expired-result overwrite are guarded. Timer countdowns derive from saved deadlines instead of writing a full state snapshot each second. The earlier review below records conditions at the time of that review, including System Builder checklist concurrency and the YouTube endpoint quota.

## November 29, 2026 release review

**Decision — Hold the release.** Multi-tab persistence can lose or restore data, and normal navigation can replace a session before its result is recorded. The candidate was reviewed locally against working-tree changes based on `632d3b5`.

### Confirmed release blockers

| Area | Scenario | Observed result |
| --- | --- | --- |
| Reset Local Data | Start a session in one tab and confirm Reset Local Data in another tab. | The still-running tab writes back the cleared session on a timer tick. [Reset and persistence](frictionJS.js#L1804) |
| Thought Parking | Save a thought in one tab and open Settings in a tab that was already open. | The second tab rewrites its old snapshot and drops the saved thought. [Application persistence](frictionJS.js#L541) |
| System Builder | Open different systems in two tabs and check one action in each. | The second save erases the first system’s checklist change. [Builder persistence](system-builder.js#L141) |
| Paused timer | Pause a session, go Home, and choose Jump Into Focus. | Friction starts a new session instead of retaining the paused timer and its counters. [Session start](frictionJS.js#L555) |
| Expired timer | Let a session expire and press Start Session before recording its result. | The new session replaces the pending result. [Session controls](frictionJS.js#L1302) |

Two additional saved-state cases failed. An invalid stored timer deadline displayed `NaN:NaN` and a saved duration of 999 minutes displayed `999:00`, outside Friction’s 10–60 minute limits. Both came from synthetic local storage fixtures. [Saved-state normalization](frictionJS.js#L377)

### Feature and browser coverage

- **Static checks and five validator unit tests passed.** They covered routes, markup, security-header configuration, pet artwork, and YouTube video and playlist validation with mocked provider responses.
- **51 of 53 browser cases passed.** Coverage included the timer lifecycle, penalties and rewards, weekly reset, all seven adaptive coach modes, Thought Parking, local reset in a single tab, all 60 pet illustrations, System Builder’s full reading-plan flow, Motivation and spoken quote handoff, generated audio, Spotify player loading, and curated YouTube handoffs. Browser coverage included Chromium, Chrome, Edge, WebKit, Comet, and responsive projects from 320 to 1440 pixels. Traces are in `/private/tmp/friction-nov29-release`.
- **Firefox automation blocked.** Playwright’s Firefox failed before loading the app. Installed Firefox passed a manual private-window smoke test for starting, pausing, resuming, completing, and opening System Builder and Motivation.
- **Live custom YouTube validation skipped.** The local server lacks `YOUTUBE_API_KEY`. Spotify’s live embed loaded. Signed-in full-track playback, every third-party upload’s current availability, physical mobile devices, and full assistive-technology coverage were outside the verified matrix.

### Security coverage and release conditions

- The managed Codex Security tool refused to attach because this checkout differed from its recorded scan target. The fallback was a manual source and configuration review with automated local security checks.
- The tested controls rejected unsafe media links, rendered saved text without interpreting it as markup, kept pasted query data out of the Spotify frame, returned required security headers locally, and denied access to private paths. The source review checked the fixed YouTube API destination, bounded playlist work per request, and server-side credential handling. The candidate-text check found no matches for the common credential formats searched. `npm audit` reported zero advisories for the locked dependency tree.
- The custom YouTube endpoint has no request-rate limit in the reviewed code. Confirm a deployment-level limit before enabling the provider key to protect its shared request quota. The repository excludes `.vercel/` and `.private-assets/`, while generic `.env` and `.env.local` paths lack Git ignore rules. Add those ignore rules before using a local key file.
- Finish the reset and persistence fixes first, then rerun the timer and recovery cases. Verify the exact deployment’s headers, asset exclusions, and live custom-YouTube configuration once a hosted preview is authorized.

[Local candidate](http://127.0.0.1:4173/)

---

## November 28, 2026 release review

**November 28, 2026** · Local candidate based on `632d3b5` with workspace changes · macOS 27.3 · Node 22.22.3 · Playwright 1.63.0

**Review status:** Local preview is ready for review at `http://127.0.0.1:4173/`. Production release remains on hold pending a live YouTube validation check and completion of the browser QA gaps below.

**Hosted preview:** The linked Vercel project was verified. Automatic approval review rejected the transfer of several source files because it required explicit authorization for the external upload. No hosted deployment was created.

## Results

| Run | Result | Evidence |
| --- | --- | --- |
| Pre-change release suite | 46 passed, Firefox launch blocked | Isolated Playwright run, `/private/tmp/friction-baseline` |
| Updated static checks | Passed | 14 required files, 5 HTML pages, and all 60 sketch drawings |
| YouTube validator unit tests | 5 passed | Public video and playlist, pagination, category, unavailable items, bad input, server and key failure |
| Updated release suite | 49 passed, 1 skipped, Firefox launch blocked | Playwright traces and diagnostics in `/private/tmp/friction-review-suite` |
| Additional weekly-reset and adaptive-coach coverage | 2 passed | Chromium, `/private/tmp/friction-additional-cases` |
| Comet smoke | Passed on retry | Installed Comet using an isolated profile, `/private/tmp/friction-comet-retry` |
| Installed Firefox manual smoke | Partial pass | Home, Focus timer at 30:00, System Builder, and all four Dragon stage/stress cards opened |
| Live Spotify | Passed for player load | Spotify returned a live playlist frame and the Open in Spotify control was visible |
| Live YouTube | Blocked | The preview key is absent. Mocked API and browser cases passed, including rechecking before opening a link |
| Asset review | Passed | All 60 combinations decoded at 320 × 320. A contact sheet and Chrome screenshot are in `outputs/` |

## Coverage

| Cases | Checks and result |
| --- | --- |
| FR-001 to FR-004 | Home navigation, both companion entry points, builder lifecycle, all modes, recovery, review, deletion, Motivation song controls, speech API invocation, denied speech/storage, and Focus handoff passed in Chromium. |
| FR-010 to FR-015 | Timer lifecycle and expiry, break and outcome controls, penalties, streak bonus, all seven coach modes, and weekly reset passed. |
| FR-020, FR-021, FR-040 | Saved-state handling, exact-confirm Local Data Reset, and Thought Parking passed. |
| FR-030 | Species selection, both growth transitions and stress triggers, recovery, and all artwork checks passed. |
| FR-050 to FR-052 | All eight local sounds, source switching, volume, break/resume, Spotify restore/removal, YouTube acceptance and recheck, and outage handling passed in automated tests. Live Spotify startup passed. Live YouTube remains blocked. |
| FR-060, FR-070, FR-071 | Settings, keyboard reset dialog, and viewport checks at 320, 390, 768, 1024, and 1440 px passed. Chrome, Edge, Chromium, WebKit, and emulated mobile/tablet passed automated smoke checks. |
| FR-080, FR-090, FR-091 | Clock fallback, denied storage, safe rendering and link parsing, local route/header checks, and policy copy checks passed. |

## Remaining checks

- Playwright’s Firefox process could not find its profile directory. Installed Firefox passed the manual navigation smoke. Playback and the full timer lifecycle still need a Firefox pass.
- Live YouTube validation requires a server-side `YOUTUBE_API_KEY` on the preview environment. The app preserves saved links and blocks opening them when the check fails.
- Actual Spotify track playback depends on the account and browser. Live testing established that the provider player loads.
- Physical-device touch and orientation, a dedicated screen-reader pass, and 200% text zoom were not run.

## Art and preview

- The active pet drawings use Friction’s original ink outlines and pastel fills. The shared artwork module draws all ten species across Baby, Teen, and Adult stages in both moods.
- [Sketch pet contact sheet](outputs/friction-sketch-pets.png). The updated Pet screen was also checked in the in-app browser.
