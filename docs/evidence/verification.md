# Verification Report

**Date of all runs:** 2026-12-31 (local system date). **Scope:** local production build served at `http://localhost:3000` from `/home/vincent/projects/arcroute`; dev server checked separately on port 3001. Sections 1–7 describe that local verification. After it completed, the repository was pushed to GitHub and deployed to Vercel on the same day; §8 records the hosted check. At the time of the local Lighthouse runs no public origin existed; the hosted deployment now exists but still has no CrUX field data.

**Environment:** Linux x86_64; Node **v22.23.4**; npm **10.9.9**; Next.js **16.5.3** (App Router, Turbopack); React **19.3.1**; TypeScript **5.9.3**; ESLint **9.39.5** (flat config); Vitest **5.1.2**; Chromium **1255** (`chrome-linux64/chrome`, headless `--no-sandbox --disable-dev-shm-usage`) driven by Playwright (library at `/home/vincent/.npm/_npx/2ca69c37ec51ffae/node_modules/playwright` and Playwright MCP); Lighthouse **11.7.1** installed temporarily in `/tmp/opencode/lighthouse-run` (outside the repository).

**Final build identity:** `next.config.ts` was last changed at 05:33 local to disable Next.js's auto-generated `AGENTS.md` and upgrade notices (`agentRules: false`, `experimental.agentUpgrade: false`). After that change: lint, typecheck, 72 unit tests and `npm run build` all passed again (build log `/tmp/opencode/arcroute-build.log`); the production server was restarted from that build. All final E2E runs and screenshots below come from that build.

## 1. Gate results

| Gate | Command / method | Result | Evidence |
| --- | --- | --- | --- |
| Install | `npm install --no-audit --no-fund --prefer-offline --fetch-retries=5 --fetch-timeout=180000` | **Pass** (run during initial build; 379 packages, `package-lock.json` committed). Not re-run from a clean clone afterward — see Not verified. | `package.json`, `package-lock.json` |
| Lint | `npm run lint` (`eslint .`) | **Pass** — 0 problems (re-run 05:34 after `next.config.ts` edit) | terminal output |
| Typecheck | `npm run typecheck` (`tsc --noEmit`) | **Pass** — no errors (re-run 05:34) | terminal output |
| Unit tests | `npm test` (`vitest run`); JSON reporter re-run for per-file counts | **Pass — 72/72** in 5 files, 0 failed, exit 0 | `tests/*.test.ts`; breakdown in §2 |
| Production build | `npm run build` | **Pass** — exit 0. `/` static, `/icon.svg` static, `/api/arc/network`, `/api/cctp/attestation`, `/api/cctp/fees` dynamic; `/AGENTS.md` not created | `/tmp/opencode/arcroute-build.log`; route output below |
| Production server | `npm start -- -p 3000` → `next start` | **Pass** — Ready in 205 ms; `GET /` → 200; all browser suites ran against it | server log |
| Dev server | `npm run dev -- -p 3001` | **Pass** — Ready in 884 ms; `GET /` → 200 (110,948 bytes, title "ArcRoute — CCTP testnet preflight for Arc"); `GET /api/cctp/fees?source=base-sepolia` → 200 in 3.4 s with live JSON; no `AGENTS.md` generated; server stopped, port 3001 freed | terminal output; earlier dev run at 04:33 also 200 |
| Primary journey (desktop 1440×900) | Scripted Playwright/Chromium, core suite | **Pass — 95/95** assertions, exit 0. Happy-path console errors: 0. Deliberate all-zeros hash lookup produced exactly 1 expected 404 network log; zero third-party requests | `docs/evidence/e2e-core-results.json`; screenshots `01`–`14` |
| Primary journey (Playwright MCP, live) | Playwright MCP navigation, evaluate, click, console | **Pass** — fonts loaded, no horizontal overflow, live fees read, Arc Live, sample lookup Complete, 0 console errors before refresh; manual Arc Refresh hit a real 502 after retries → Stale state → "Retry refresh" → Live (details §4) | MCP outputs quoted in §4 |
| Mobile 390×844 | Scripted Playwright/Chromium, responsive suite | **Pass — 48/48** assertions on rerun, exit 0 (covers keyboard, a11y, contrast, 390, 320, zoom, 200% text, reduced motion; zero console errors in keyboard/390/320/zoom sessions) | `docs/evidence/e2e-responsive-results.json`; screenshots `20`–`39`, `14` |
| States & failure paths | Scripted Playwright/Chromium with `page.route` mocks | **Pass — 23/23**, exit 0. Covers planner loading / 502 / Standard fallback / malformed payload / retry; tracker loading / 502 / 504 / mismatched payload / network abort / retry; Arc loading / initial 502 + Retry / refreshing / stale 504 + Retry | `docs/evidence/e2e-states-results.json`; screenshots `40`–`42`, `44`–`49` |
| Keyboard + focus | Responsive suite (keyboard session) | **Pass** — skip link first tab stop, Enter moves focus to `<main>`; 21 tab stops all have solid ≥2 px accent rings (3 px on controls, `rgb(184, 66, 24)`; dark card `rgb(240, 163, 124)`); arrow keys switch radio modes; Enter submits; Escape causes no unintended change | `docs/evidence/e2e-responsive-results.json`; `20`–`22` |
| Automated accessibility | Lighthouse 11.7.1 (accessibility category) + scripted static audit + computed contrast | **Pass** — Lighthouse Accessibility **100** mobile and desktop (0 weighted audit failures); static audit found one `h1`, no skipped heading levels, all inputs labelled, accessible names on controls/links, external links `rel="noopener noreferrer"` + new-tab wording, `role="alert"` errors, `aria-busy` during loads, labelled keyboard-focusable table region, zoom not disabled; all 25+ sampled text/background pairs met ≥ 4.5:1 (large text ≥ 3:1) | `lighthouse-mobile.json`, `lighthouse-desktop.json`, `e2e-responsive-results.json` |
| Performance (lab) | Lighthouse CLI 11.7.1, one mobile and one desktop run | **Pass with caveat** — Mobile Perf 83, LCP 2.8 s, CLS 0, TBT 480 ms; Desktop Perf 99, LCP 0.7 s, CLS 0.04, TBT 80 ms. Mobile TBT is above the 200 ms "good" target; no field/INP data | `docs/evidence/lighthouse-mobile.json`, `lighthouse-desktop.json`; §5 |
| Slop scan | `node ~/.config/opencode/skills/product-craft/scripts/slop-scan.mjs /home/vincent/projects/arcroute --strict` | **Pass** — final output recorded in §6 (exit 0). One real `[high] looping-motion` hit found and fixed earlier by replacing the animated loading spinner with static loading text + stamp + `aria-busy` | §6 |
| README / screenshots current | Manual cross-check of files, values and screenshot timestamps | **Pass** — 43 screenshots captured 05:35–05:37 from the final build; README values (72 tests, 95/23/48 assertions, Lighthouse numbers) match this report | `docs/evidence/`; `README.md` |
| Deploy verification | `vercel deploy --prod`; public GitHub repo; curl + scripted Chromium against https://arcroute-three.vercel.app | **Pass** — see §8 (deployment occurred after the local verification above; hosted Lighthouse not re-run) | `15-vercel-live-desktop.png`, `16-vercel-live-mobile-390.png`; §8 |
| Clean-clone demo | Fresh clone + install + start | **Not verified** — install was run in place, not from a fresh clone; `.gitignore` excludes `node_modules`, `.next`, `*.tsbuildinfo`; `README.md` documents prerequisites and commands | `.gitignore`; gap register in `docs/traceability.md` |

**Production build route output (tail):**

```text
Route (app)
┌ ○ /
├ ○ /_not-found
├ ƒ /api/arc/network
├ ƒ /api/cctp/attestation
├ ƒ /api/cctp/fees
└ ○ /icon.svg

○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```

## 2. Unit test roster (`npm test`, exit 0)

| File | Tests | Focus |
| --- | --- | --- |
| `tests/planner.test.ts` | 36 | Amount parsing/formatting, exact `BigInt` micro-USDC fee/receive math, rounding ceiling, cap at amount, zero/edge fees, invalid input messages, fee-to-display helpers |
| `tests/validation.test.ts` | 5 | Transaction/message hash validation, lowercasing, whitespace, wrong length/chars |
| `tests/chains.test.ts` | 5 | Source chain registry, domain IDs, chain IDs, sample transaction fields, source links |
| `tests/iris.test.ts` | 16 | Fee response parsing, Fast/Standard selection, V2 message lookup across domains, V1 attestation lookup, 404 vs upstream error mapping, malformed payload handling, timeouts |
| `tests/arc.test.ts` | 10 | Sequential RPC calls, chain ID 5042002 validation, retry on network/HTTP/per-attempt timeout, backoff and exhaustion, no retry on chain mismatch or malformed payload, overall timeout → 504 |
| **Total** | **72** | 5 files, 72 passed, 0 failed (JSON reporter re-run; `npm test` duration ≈ 0.7 s) |

## 3. Browser evidence: scripted Playwright suites

The three suites are standalone `.mjs` scripts kept in `/tmp/opencode/` (not committed to the repo — recorded as a reproducibility gap). They launch the cached Chromium 1255 against the running production server; result JSON files are committed under `docs/evidence/`.

**Core suite — 95/95 (`e2e-core-results.json`, run finished 04:35:29Z):**
- Initial defaults (Base Sepolia, `100`, Fast), live estimate values, route rail, fee provenance URL + UTC read time.
- All four source chains: domain, chain ID, live Fast fee (0.325 bps Base/OP/Arbitrum, 0.25 bps Ethereum) and Standard 0 bps, attestation timing text, receive calculation.
- Mode switching with arrow keys; valid edge amounts (`.5`, `1,000,000`) and seven invalid amounts (`""`, `abc`, `1,000`, `0`, `-5`, 7 decimals, `>1,000,000`) with inline errors.
- Tracker idle and invalid inputs; sample transaction live lookup → Complete + "Sample transaction" stamps, decoded amount `0.03 USDC`, fee executed `0.000001`, max fee `0.000001`, mint tx link, Iris JSON link, provenance; message-hash lookup → live Pending state; editing input cancels/reset to idle; no polling observed over 3.2 s; no third-party requests.
- Zero console errors on happy paths; the deliberate all-zeros hash lookup added exactly one expected 404 network log. Full-page desktop screenshot `10-desktop-full.png`.

**States suite — 23/23 (`e2e-states-results.json`, run finished 04:39:11Z):** API responses mocked with Playwright `page.route` (Playwright MCP has no request-interception tool, so mocking used the scripted library).
- Planner: loading state (`aria-busy`), Fast fee 502 → "Fast fee unavailable" + Retry fee read, Standard fallback during fee outage (documented 0 bps, 100.00 USDC receive, ~15–19 min ref., explicit notice), live recovery with Retry, malformed 200 payload → guarded error, retry recovery with 0.25 bps → fee 0.0025 / receive 99.9975.
- Tracker: loading state (disabled submit + sample, "Checking Circle Iris…"), 502 → `role="alert"` panel, message + "Your input is unchanged.", input preserved, Retry lookup; 504 timeout envelope; mismatched payload kind guard; network abort → "Could not reach the ArcRoute server…"; Retry resolves to live result.
- Arc panel: loading state; initial 502 → "Unavailable" + Retry → live recovery (5042002, block > 80M); refreshing state (disabled "Refreshing…", `aria-busy`); 504 on refresh → stale alert keeping last good block/reading, snapshot + failure timestamps, "Retry refresh"; Retry → Live with advanced reading.

**Responsive / keyboard / a11y suite — 48/48 (`e2e-responsive-results.json`, run finished 04:37:53Z):**
- Skip link first tab stop, visible 3 px accent ring, Enter sets `#main-content` and moves focus to `<main>`.
- 21 tab stops all show solid ≥ 2 px rings; radio cards show ring on the card; keyboard-only tracker mode switch (ArrowRight) → Tab → Enter → live pending result; Escape is a harmless no-op (no dialogs/menus); Enter on "Load sample tx" → live Complete; Enter on Arc Refresh → Live reading advances.
- Static a11y audit: single `h1`, no heading-level jumps, header/main/footer landmarks, labelled nav, labels and accessible names, external-link safety, SVG `aria-hidden`, table region, zoom allowed, skip target, live regions.
- Computed contrast: 25+ text/background pairs met ≥ 4.5:1 (or ≥ 3:1 for large text); input placeholder uses `--muted`.
- Layout: 390×844 (header nav, tap targets ≥ 44 px for brand/primary controls), 320×844 reflow (no page-level horizontal overflow, Arc block fits, comparison table scrolls inside labelled keyboard-focusable region), 720×450 CSS px as 200%-zoom equivalent at 1440×900, 1440×900 and 390×844 with 200% root text (header wraps, no clipped actions), `prefers-reduced-motion: reduce` (transitions/smooth scroll disabled, no looping animation).
- Zero console errors in keyboard, 390, 320, and 200%-zoom sessions.
- **Flake observed and resolved:** the first final-build run of this suite failed 1/48 — "keyboard session: zero console errors" captured one browser network log `Failed to load resource: the server responded with a status of 502 (Bad Gateway)` from the flaky public Arc RPC during initial load (the UI recovered and every other assertion passed). An immediate rerun on the same build passed 48/48 with zero console errors. The core suite's happy-path check passed 95/95 with zero console errors on the same build.

## 4. Playwright MCP live pass and real upstream failure

At 04:39–04:40 UTC on 2026-12-31, the Playwright MCP browser was driven against `http://localhost:3000/` on the final build:

- **Load:** title `ArcRoute — CCTP testnet preflight for Arc`; `document.fonts.status = "loaded"`; page horizontal overflow `0`; heading "Clear the route before you burn."
- **Live data:** planner status "Fee rate read from Iris sandbox at 04:39:31 UTC"; Arc panel Live, chain ID `5042002 (0x4cef52)`, latest block `80,165,069`, reading `04:39:33 UTC`.
- **Sample transaction (live):** clicking "Load sample tx" returned `.result-panel.is-ok` with "Attestation complete", "Sample transaction", source tx `0x09ee1383…c9c1711e9`, route Base Sepolia → Arc Testnet, amount `0.03 USDC`, fee executed `0.000001 USDC`, max fee `0.000001 USDC`, Arc mint tx `0x32564a20…b471e9`, CCTP version `v2`, Iris read `04:39:51 UTC`. Console errors at this point: **0**.
- **Manual Arc Refresh during a real upstream outage:** Refresh returned 502 from `/api/arc/network` after the server's retry budget, and the UI showed **Stale** with "Refresh failed — showing last good reading", retained block `80,165,069`, snapshot `04:39:33 UTC`, and failure time `04:40:08 UTC` (one browser console 502 resource log, as expected for a failed network request).
- **Recovery:** clicking "Retry refresh" returned **Live**, block `80,165,174`, reading `04:40:25 UTC`, alert cleared.

This was a genuine failure of the public Arc Testnet RPC, not a mock; it demonstrates the stale/retry design under real conditions. The RPC had been probed earlier: fresh connections intermittently drop (~50% observed) while warm calls succeed in ~0.2–0.9 s; `src/lib/arc.ts` retries up to 6 times within an 8 s budget (12/12 sequential `GET /api/arc/network` probes returned 200 after that change; a cold first call took 7.89 s, then 0.43–0.89 s).

Live values recorded earlier the same day (all from the documented public endpoints; see `docs/research.md`):
- Iris sandbox fees to domain 26: domains 2/3/6 → `[{1000, 0.325}, {2000, 0}]`; domain 0 → `[{1000, 0.25}, {2000, 0}]`.
- Sample tx decoded: amount 30000 micro-USDC, maxFee 1, feeExecuted 1, CCTP v2, attestation complete, mint tx `0x32564a208228083e9b36098c726c84a55eee48301b41c88e65cd6476e8b471e9`.
- Pending V1 message probe `0x912f22a13e9ccb979b621500f6952b2afd6e75be7eadaed93fc2625fe11c52a2` → `{"attestation":"PENDING","status":"pending_confirmations"}`.
- Unknown hash probe → HTTP 404 from Iris, surfaced as "No CCTP message found" with "Check again".

## 5. Lighthouse lab measurement

Lighthouse **11.7.1** was installed outside the repo in `/tmp/opencode/lighthouse-run` (registry attempts: `lighthouse@13.9.1` failed — `No matching version found for devtools-protocol@0.0.1774225`; `lighthouse@12.8.2` failed — `No matching version found for bare-fs@^4.8.2`; `lighthouse@11.7.1` installed successfully). No system Chrome existed, so `CHROME_PATH` pointed at Playwright Chromium 1255.

Commands (run 04:27–04:28 UTC against the production server; **one run per preset**, no medians — single synthetic snapshots):

```bash
CHROME_PATH=~/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome \
  node node_modules/lighthouse/cli/index.js http://localhost:3000/ \
  --output=json --output-path=/tmp/opencode/lh-mobile.json \
  --chrome-flags="--headless=new --no-sandbox --disable-dev-shm-usage" \
  --only-categories=performance,accessibility,best-practices,seo --quiet

# Desktop: same command with --preset=desktop
```

| Metric / field | Mobile (default emulation) | Desktop (`--preset=desktop`) |
| --- | --- | --- |
| Fetch time (UTC) | 2026-12-31T04:27:44Z | 2026-12-31T04:28:09Z |
| Form factor / screen | Mobile, 412×823, DPR 1.75 (Moto G Power emulation) | Desktop, 1350×940, DPR 1 |
| Throttling | Simulated: RTT 150 ms, 1,638.4 kbps down / 675 kbps up, **4× CPU slowdown** | Preset desktop: RTT 40 ms, 10,240 kbps, 1× CPU (Lantern) |
| Performance score | **83** (0.83) | **99** (0.99) |
| Accessibility / Best Practices / SEO | **100 / 100 / 100** | **100 / 100 / 100** |
| FCP | 1.7 s (1,718 ms) | 0.5 s (469 ms) |
| LCP | **2.8 s** (2,764 ms) | **0.7 s** (665 ms) |
| Total Blocking Time (TBT) | **480 ms** (476 ms) | **80 ms** (79 ms) |
| Cumulative Layout Shift (CLS) | **0** | **0.04** (0.0395) |
| Speed Index / Time to Interactive | 1.7 s / 3.1 s | 0.5 s / 0.9 s |
| Document response time | 10 ms (7 ms) | 10 ms (9.8 ms) |
| Total byte weight / requests | 242 KiB / 14 requests (6 scripts, 3 fonts, 1 CSS, 1 document, 2 fetches, 1 other) | 242 KiB |
| Run warnings | none | none |

Interpretation, including failing sub-metrics:
- **Mobile:** CLS 0 is good. **LCP 2.8 s is above the 2.5 s "good" threshold**, and TBT 480 ms (Lighthouse's lab responsiveness proxy) is well above the 200 ms "good" target; FCP 1.7 s and Speed Index 1.7 s are within "good". Weighted performance audits below 1: FCP 0.91, LCP 0.84, TBT 0.60. Other diagnostics under 0.9: render-blocking-resources (760 ms potential savings), unused JavaScript (53 KiB potential), main-thread work 3.4 s, max potential FID 0.28; six JS chunks total, largest 71 KiB, plus two variable font files (39 KiB JetBrains Mono, 29 KiB Instrument Sans).
- **Desktop:** FCP 0.5 s, LCP 0.7 s, TBT 80 ms and Speed Index 0.5 s are good; CLS 0.04 is within the ≤ 0.1 "good" threshold but above zero. It was not further diagnosed; the `layout-shifts` audit produced no itemized culprits in the report, so any font-swap/hydration explanation would be a hypothesis, not a finding.
- **INP / field data:** Lighthouse lab does not measure field INP. No CrUX field data existed for `localhost` when these runs were made, and the later Vercel deployment has no field data yet, so no p75 field claim is made. TBT is reported as the lab responsiveness signal. These are single synthetic runs under the stated conditions, not evidence of real-user p75.
- Raw reports: `docs/evidence/lighthouse-mobile.json`, `docs/evidence/lighthouse-desktop.json`.

## 6. Slop scan

Command: `node ~/.config/opencode/skills/product-craft/scripts/slop-scan.mjs /home/vincent/projects/arcroute --strict`

- **Earlier run (first pass):** flagged one `[high] looping-motion` hit for the infinite spinner keyframe animation. Fixed by removing `.spinner`/`@keyframes spin` entirely and using static "Checking…" / "Loading" text + stamp + `aria-busy` + disabled controls.
- **Final run (after all source and documentation edits):** exit code **0**; output:

  ```text
  No heuristic slop signals found in 32 file(s).
  ```

  No high, medium or low signals remained. Two earlier intermediate runs saw 4 medium `placeholder-copy` hits on Markdown task-list checkboxes in `docs/traceability.md`; those checkboxes were rewritten as plain "Done —" lines (content unchanged) and the hits disappeared. The scan is heuristic only and does not replace the manual visual review.

## 7. Screenshot and artifact index (`docs/evidence/`)

43 local PNG screenshots from the final production build via scripted Chromium 1255 (05:35–05:37 local), 2 hosted-deployment screenshots (05:17 UTC), and 5 JSON evidence files. Number `43` is intentionally unused (a discarded capture slot).

| Range / file | What it shows |
| --- | --- |
| `01-desktop-1440.png` | Desktop first viewport: header, hero, planner with live fee estimate |
| `02-planner-standard.png` | Planner with Standard mode selected |
| `03-planner-invalid.png` | Planner inline validation error on bad amount |
| `04-tracker-section.png` | Tracker idle state |
| `05-tracker-invalid.png` | Tracker invalid hash error |
| `06-tracker-not-found.png` | Tracker live not-found state (all-zeros hash) |
| `07-tracker-sample-complete.png` | Live sample lookup → Complete + Sample transaction stamps, decoded fields, mint tx |
| `08-tracker-message-pending.png` | Message-hash lookup → Pending state |
| `09-arc-panel.png` | Arc Testnet panel Live: chain ID 5042002, block, reading time |
| `10-desktop-full.png` | Full desktop page |
| `11-route-mechanics.png` | Route mechanics explainer (Burn → Attest → Mint) |
| `12-arc-notes.png` | Arc field notes section |
| `13-method-sources.png` | Method and numbered sources section |
| `14-mobile-390-full.png` | Full mobile page at 390×844 |
| `15-vercel-live-desktop.png` | Hosted Vercel production URL: tracker sample Complete + Arc panel Live |
| `16-vercel-live-mobile-390.png` | Hosted Vercel production URL at 390×844 after switching to viewport width |
| `20`–`22-focus-*.png` | Skip-link, amount input, and mode-radio focus rings |
| `23`–`27-mobile-390-*.png` | 390×844 hero, tracker idle, Arc panel, tracker sample result, sources |
| `28`–`32-mobile-320-*.png` | 320×844 hero, table inside scroll region, tracker, sample result, Arc panel (note 320px Arc endpoint wraps) |
| `33`–`35-zoom-200-equivalent-*.png` | 720×450 CSS px (200% zoom of 1440×900) top, planner, tracker |
| `36`–`37-text-200-desktop-*.png` | 1440×900 with 200% root text: top, planner |
| `38`–`39-text-200-mobile-*.png` | 390×844 with 200% root text: header wraps nav to second row, hero |
| `40-planner-loading.png` | Planner loading (static text, `—` values, no spinner) |
| `41-planner-fee-error-fast.png` | Fast fee API 502: "Fast fee unavailable" + Retry fee read |
| `42-planner-standard-fallback.png` | Standard selected during fee outage: documented 0 bps fallback with explicit notice |
| `44-tracker-loading.png` | Tracker loading with disabled buttons |
| `45-tracker-error.png` | Tracker API error panel with input preserved + Retry lookup |
| `46-arc-loading.png` | Arc panel loading state |
| `47-arc-error.png` | Arc panel initial failure → "Unavailable" + Retry |
| `48-arc-refreshing.png` | Arc panel refreshing (disabled "Refreshing…") |
| `49-arc-stale.png` | Arc panel stale after failed refresh, last good reading + timestamps + Retry refresh |
| `e2e-core-results.json` | 95/95 core assertions, console checkpoints, error-response log |
| `e2e-states-results.json` | 23/23 mocked-state assertions |
| `e2e-responsive-results.json` | 48/48 keyboard/a11y/contrast/responsive/zoom assertions |
| `lighthouse-mobile.json`, `lighthouse-desktop.json` | Full Lighthouse 11.7.1 reports |

MCP vs scripted distinction: the MCP tool was used for the live interaction pass in §4; deliberate failure injection (blocked/malformed API responses) was done in the scripted Playwright library because the MCP server here exposes no route-interception tool. Earlier exploratory MCP screenshots were superseded by the final-build captures listed above.

## 8. Hosted deployment verification (follow-up)

After the local verification above, the user asked for the project to be pushed to GitHub and given a live URL. The initial "no deployment" constraint was superseded for that follow-up; no paid services or secrets were used (Vercel CLI was already authenticated on this machine).

- **GitHub:** public repository https://github.com/vincentofweb3/arcroute, default branch `main`; commits `1bb55ea` (initial build), `9610dc0` (ignore `.vercel`), plus a documentation commit adding this section and the live links. Pushed with `gh repo create` / `git push`; first push attempt hit HTTP 408 and succeeded on retry.
- **Vercel:** project `arcroute` under `vincentofweb3s-projects`; production deployment `dpl_AsVTvpiem5VD5ThwTUHtfviPaZbv`; production URL **https://arcroute-three.vercel.app**. CLI: cached `vercel@68.7.0`, `vercel deploy --prod --yes -p arcroute --create-if-missing` → exit 0.
- **Anonymous HTTP checks (no auth, from this machine):**
  - `GET /` → **200**, 94,365 bytes, `<title>ArcRoute — CCTP testnet preflight for Arc</title>`; security headers present (`X-Content-Type-Options: nosniff`, `Referrer-Policy`, `X-Frame-Options: DENY`, `Permissions-Policy`; no `X-Powered-By`).
  - `GET /api/cctp/fees?source=base-sepolia` → **200** in 1.62 s; `minimumFeeBps: 0.325` (Fast), `0` (Standard) for domain 6 → 26.
  - `GET /api/arc/network` → **200** in 1.34 s; chain ID `5042002` (`0x4cef52`), block `80169521`; a later browser load showed block `80,169,569` at `05:17:02 UTC` and "Live".
  - `GET /api/cctp/attestation?type=tx&hash=0x09ee1383…c9c1711e9` → **200** in 1.47 s; `kind: tx`, `status: complete`, `amountMicro: 30000`, fee executed `1`, mint tx present.
  - `GET /api/cctp/attestation?type=message&hash=0x912f22a1…11c52a2` → **200**; `status: pending`, `rawStatus: pending_confirmations`.
- **Browser check on the deployed URL (scripted Chromium 1255, 1440×900 then 390×844):** fonts loaded, title correct, planner status "Fee rate read from Iris sandbox at 05:17:02 UTC", Arc panel Live (`5042002 (0x4cef52)`, block `80,169,569`), page horizontal overflow `0` at both widths; clicking **Load sample tx** returned "Attestation complete" + "Sample transaction" (`.result-panel.is-ok`); **0 console errors, 0 page errors**; screenshots `docs/evidence/15-vercel-live-desktop.png` (tracker + Arc) and `16-vercel-live-mobile-390.png` (390px view).
- **Not re-run on the hosted URL:** Lighthouse lab (numbers in §5 remain from the local production build), the mocked failure-state suite, the full responsive/keyboard/200%-zoom matrix, cross-browser/screen-reader checks, and CrUX/INP field measurement. The hosted URL was also not connected to automatic GitHub deployments; later doc commits are pushed to GitHub and the site was redeployed from the same tree.

## 9. Verified, failing/incomplete, not verified

### Verified working
- Read-only planner with four CCTP testnet sources, arc-aware live fee estimates, exact integer fee math, validation, loading/error/retry states, reference-estimate labelling and provenance.
- Live Arc Testnet panel (chain 5042002, latest block, UTC reading, manual refresh, loading/error/stale/retry) from the official public RPC, server-side; real upstream failure observed and handled.
- Tracker for source tx hash (V2, four domains) and message hash (V1, status only) with live Complete/Pending/Not-found, validation, API-error, timeout, network, mismatch and retry states; one real labelled sample that runs live.
- Explainer sections and source list checked against primary Circle/Arc documentation (14 sources, access date 2026-12-31); no invented metrics, logos, testimonials or placeholder claims.
- 72 unit tests, lint, typecheck, production build, production server, dev server, 95/95 core, 23/23 states, 48/48 responsive/keyboard/a11y assertions, MCP live pass, Lighthouse mobile/desktop, slop scan.
- Keyboard path, focus visibility, labels, landmarks, heading hierarchy, contrast, 320px reflow, 200% zoom equivalent, 200% text, reduced motion.
- Repository clean of secrets/keys; `.env.example` contains only comments; no wallet or transaction code.
- Public GitHub repository and Vercel production deployment serving the app anonymously with live fees, Arc RPC and tracker data; hosted browser check passed with zero console errors at 1440×900 and 390×844 (§8).

### Failing or incomplete
- **Mobile Lighthouse performance:** Perf 83; LCP 2.8 s (slightly over the 2.5 s "good" lab target) and TBT 480 ms (over 200 ms) under default mobile emulation with 4× CPU slowdown. Not optimized further; recorded as a known lab gap, not a field claim.
- **Desktop CLS 0.04:** within the "good" threshold but non-zero and not diagnosed.
- **Playwright E2E scripts are not committed** (kept in `/tmp/opencode/`); results JSON is committed, but the suites cannot be re-run from the repo without re-adding specs. No CI pipeline exists.
- **Upstream volatility:** public Arc Testnet RPC and Iris sandbox are live third-party services; during verification the Arc RPC returned a real 502 after server retries on one MCP refresh (stale state shown, retry succeeded) and a transient 502 hit one initial load in the first responsive run (rerun clean). Demo behavior depends on these services; error/stale UI is the fallback.
- **Lighthouse lab only, single run per preset:** no medians, no repeatability stats, no INP field measurement.

### Not verified and why it matters
- **CrUX field data / real-user p75** — `localhost` has no CrUX record, and the new Vercel deployment is too new/has no field data; lab numbers are not field evidence.
- **Hosted performance and full hosted state matrix** — the Vercel URL received an anonymous HTTP/API check and a desktop + 390px Chromium smoke pass (§8), but Lighthouse, mocked failure states, keyboard/zoom/200%-text checks and cross-browser tests were not re-run against the hosted URL. Those results remain from the local production build.
- **Clean-clone reproduction** — install/build/start were verified in the working directory, not from a freshly cloned repository; a newcomer could hit registry-mirror availability issues (e.g., some Lighthouse versions were unavailable in this environment).
- **Screen readers and other browsers** — no NVDA/JAWS/VoiceOver, Firefox, Safari, WebKit, or real touch devices were available; only Chromium 1255 headless and Lighthouse's Chromium were tested. RTL/CJK localization was not tested.
- **WCAG 1.4.12 text-spacing override** — 200% zoom equivalent and 200% root text were tested, but the bookmarklet-style line-height/letter-spacing/word-spacing override was not.
- **JavaScript disabled** — the page is server-rendered and would show static content, but interactive states were not tested without JS.
- **Real wallet/signing/transactions** — by design out of scope (read-only, no keys, no funds moved).
- **Lighthouse installation inside the project** — deliberate: Lighthouse 11.7.1 ran from a temporary directory to keep repo dependencies minimal; versions 12.8.2 and 13.9.1 could not install due to missing transitive packages in the registry mirror.
