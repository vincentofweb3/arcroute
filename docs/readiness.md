# Testing, Demo, and Submission Readiness

**Project:** ArcRoute — read-only CCTP testnet preflight desk for moving USDC onto Arc.
**Review date:** 2026-12-31. **Evidence source:** `docs/evidence/verification.md`, E2E result JSONs, Lighthouse JSON, screenshots in `docs/evidence/`.
**Scope caveat:** no official hackathon page, rubric, or submission form was supplied with the brief. This review measures readiness against the brief's own requirements and general product-craft gates; it does not claim compliance with any external event.

# Part A — Testing strategy and results (Stage 7)

## Coverage plan

| Area | What to cover | How | Status |
| --- | --- | --- | --- |
| Core functionality | Planner (4 sources, amount, Fast/Standard, fee/receive/timing/rail), live Arc panel, tracker (tx + message hash, sample), explainers/sources | Scripted Chromium core suite 95/95 on production build; live Playwright MCP pass | Covered |
| Edge cases | Empty, non-numeric, commas, zero, negative, >6 decimals, >1,000,000, `.5`, `1,000,000`; zero fee; tiny amount; 404 all-domains; input edit during lookup | Vitest 36 planner + 5 validation tests; core suite invalid/edge cases; states suite | Covered |
| Integrations | Iris fees (V2), Iris messages/attestations (V2/V1), Arc Testnet RPC (`eth_chainId`, `eth_blockNumber`) | Live probes 2026-12-31; unit tests with mocked fetch; scripted mocked 502/504/malformed/network; one real Arc RPC 502 during MCP pass | Covered |
| Error handling | Fee outage (Fast + Standard fallback), tracker 400/404/502/504/network/mismatch, Arc initial error + stale refresh, retries | States suite 23/23; core not-found; MCP real stale → retry; Vitest error-mapping tests | Covered |
| Complete states | Loading, idle/empty, error, partial (Standard fallback; stale snapshot), success, disabled/in-flight | States suite + screenshots `40`–`49`; static loading UI with `aria-busy` | Covered |
| Security | No secrets/keys/wallets; input allowlists server-side; fixed upstream URLs; security headers; no third-party browser calls | Code review of routes + `next.config.ts`; core suite asserted zero third-party requests; `.env.example` comments only | Covered (no dependency audit run — see gaps) |
| Performance | Lab LCP, CLS, TBT, byte weight, main-thread work | Lighthouse 11.7.1 mobile + desktop, one run each | Measured; mobile lab gaps disclosed |
| Responsive UI | 1440×900, 390×844, 320×844, 200% zoom equivalent, 200% text; no horizontal overflow | Scripted Chromium responsive suite 48/48; screenshots `01`, `14`, `23`–`39` | Covered in Chromium |
| Accessibility | Keyboard path, skip link, visible focus, labels/names, headings, landmarks, live regions, contrast, reduced motion | Scripted static + focus + contrast checks; Lighthouse Accessibility 100 both presets | Covered; screen-reader/cross-browser not verified |
| Product craft | Frozen five-line direction, hierarchy, honest copy, one icon set, no fake metrics, slop scan, fresh screenshots | Manual direction check; copy audit against `docs/research.md`; `slop-scan --strict`; visual review of final captures | Covered |
| Deployment | Build succeeds in deployed environment | Vercel production deploy (`vercel deploy --prod`); anonymous curl + scripted Chromium smoke pass | Covered |
| Reproducibility | Clean checkout + documented steps reproduces the demo | In-place install/build/start/dev verified; fresh clone not exercised | Partial |

## Results report

| Check | Command | Result | Notes |
| --- | --- | --- | --- |
| Build | `npm run build` | pass | Exit 0; `/` + `/icon.svg` static, 3 API routes dynamic; no `AGENTS.md` generated |
| Tests | `npm test` | pass | 72/72 in 5 files (planner 36, validation 5, chains 5, iris 16, arc 10) |
| Lint | `npm run lint` | pass | 0 problems |
| Typecheck | `npm run typecheck` | pass | No errors |
| Dev server | `npm run dev -- -p 3001` | pass | `GET /` 200; fees API 200 with live JSON; stopped; port freed |
| Production server | `npm start -- -p 3000` | pass | `GET /` 200; used for all final browser runs |
| Primary journey (browser, 1440px) | Scripted Chromium core suite + Playwright MCP | pass | 95/95 assertions; MCP live sample lookup Complete; `01`–`10`, `11`–`13` |
| Primary journey (browser, 390px) | Scripted Chromium responsive suite | pass | 48/48 across responsive/keyboard/a11y checks; `14`, `23`–`27` |
| States (loading/empty/error/success) | Scripted Chromium states suite with route mocks | pass | 23/23; `40`–`42`, `44`–`49` |
| Keyboard + accessibility check | Scripted keyboard/focus/contrast audit + Lighthouse a11y | pass | 21 tab stops with visible rings; Lighthouse Accessibility 100; no screen-reader run |
| Slop scan (`product-craft` script) | `node ~/.config/opencode/skills/product-craft/scripts/slop-scan.mjs … --strict` | reviewed | High `looping-motion` fixed; final output and exit code recorded in `verification.md` §6 |
| Performance lab | Lighthouse 11.7.1 mobile + desktop | pass with gaps | Mobile Perf 83, LCP 2.8 s, TBT 480 ms, CLS 0; Desktop Perf 99, LCP 0.7 s, TBT 80 ms, CLS 0.04; no CrUX data |
| Deploy verification | `vercel deploy --prod --yes -p arcroute` + curl + scripted Chromium | pass | https://arcroute-three.vercel.app — home 200; fees/Arc/tracker APIs 200; 0 console errors at 1440×900 and 390×844; hosted Lighthouse not re-run |
| Clean-clone demo | — | not run | Not exercised from a fresh clone |

**Verified working:**
- Planner live fee estimates for four source testnets, exact integer fee math, Fast/Standard modes, validation and failure/retry states, labelled "Reference estimate / Not a live quote" with provenance.
- Arc Testnet live panel with chain ID 5042002, latest block, manual refresh, loading/error/stale/retry; a genuine upstream 502 was observed and recovered in the MCP session.
- Tracker tx-hash (four domains) and message-hash lookups with Complete, Pending, Not-found, invalid, loading and API-error states; labelled real sample runs live.
- Keyboard-only operation, skip link, visible focus, labels, landmarks, heading hierarchy, contrast, 320px reflow, 200% zoom equivalent, 200% text, reduced motion.
- Honest content: all numbers live, sourced (14 primary sources, 2026-12-31) or labelled reference/sample; no invented logos, testimonials, audits, TVL or usage stats.
- Hosted production deployment on Vercel (https://arcroute-three.vercel.app) and public GitHub repository (https://github.com/vincentofweb3/arcroute), both checked 2026-12-31.

**Failing, and why:**
- Nothing fails in the required local functional gates at final run. The mobile Lighthouse lab performance is below "good" on LCP (2.8 s) and TBT (480 ms) under default throttling; desktop CLS is 0.04 (within "good"). A real Arc RPC 502 caused one live stale episode (handled) and one transient 502 on an initial load during the first responsive run (rerun 48/48).

**Not verified, and the risk:**
- **No CrUX field data / hosted Lighthouse yet:** field p75 Core Web Vitals on the new Vercel deployment are unknown, hosted Lighthouse was not re-run, and the live deployment was only smoke-tested at 1440×900 and 390×844; risk that hosted/mobile performance differs from the local lab numbers.
- **No cross-browser, real-device or screen-reader testing:** Firefox/Safari, VoiceOver/NVDA/JAWS, and actual touch hardware could reveal issues Chromium headless does not. Medium risk for a demo; low-to-medium for submission polish.
- **No clean-clone install test:** registry-mirror gaps blocked two Lighthouse versions here; a new environment could hit similar package availability issues. Low risk with the committed lockfile, but unproven.
- **No official rubric or event constraints:** compliance, eligibility, and judging criteria cannot be claimed. High risk only for an actual submission, not for the technical demo.
- **Upstream volatility:** Iris sandbox and the public Arc RPC can be slow or fail; the UI exposes this honestly, but a live demo may need the recorded screenshots/states as fallback.
- **E2E scripts are not in the repo:** checks can be inspected via result JSON and screenshots but not re-run from a clean checkout without adding Playwright specs. Medium reproducibility risk.
- **No dependency audit (`npm audit`) was run:** security was reviewed by code inspection only. Low risk given the minimal runtime dependency set.

## Stage 7 exit check

- Done — every core journey exercised with real output (planner, tracker, Arc panel, explainers, error paths).
- Done — external failure paths tested with mocks and observed live (Arc RPC 502 → stale → retry).
- Done — primary journey inspected in a real browser at 1440×900, 390×844, 320×844, 200% zoom equivalent, 200% text; screenshots exist.
- Done — loading, empty, error, partial and success states checked on every data/action surface.
- Done — keyboard operation, focus visibility, labels, heading structure and contrast baseline checked.
- Done — copy/claims audit passed; no invented proof, metrics, logos, testimonials or placeholder text.
- Done — slop scan reviewed; the one real high finding (looping spinner) was fixed before the final scan; polish came after the working slice.
- Done — no secrets, keys, `.env`, wallet code or production credentials in the repository.
- Done — unverified areas named explicitly in `verification.md` and below.

# Part B — Demo and submission (Stage 9)

## Demo scenario

- **Target length:** 3–4 minutes (local screen-share or recorded walkthrough; no video file is included).
- **Audience assumed:** mixed technical judges / evaluators familiar with CCTP basics.
- **The single thing that must land:** "ArcRoute lets you see the route, fee, wait and live Arc state before you sign anything — and it tells the truth when upstream data is unavailable."

**Pre-demo checklist (run before presenting):**
- Deployment live and responding: live at https://arcroute-three.vercel.app; for local fallback run `npm run build && npm start`; verify both respond before presenting.
- RPC/API keys valid and rate-limit headroom: no keys exist; check that `rpc.testnet.arc.io` and `iris-api-sandbox.circle.com` are reachable from the demo network; allow up to 8 s for Arc retries.
- Demo account or funded testnet wallet: not needed (read-only, no wallet).
- Dependencies installed locally: `node_modules` present; Node ≥ 22.12.
- Seed or fixture data loaded: none — sample transaction is loaded through the "Load sample tx" button and runs live.
- Browser window sizes, tabs, extensions prepared: 1440×900 desktop, 390×844 mobile emulation available; production server on port 3000.
- Network fallback: open `docs/evidence/07-tracker-sample-complete.png`, `49-arc-stale.png`, `09-arc-panel.png`, `42-planner-standard-fallback.png`, `41-planner-fee-error-fast.png` if upstreams misbehave.
- Presenting view / second monitor: optional; verify zoom level (100%) and that the terminal running the server is on a second tab.

## Demo script

| Time | Action | What to say | Requirements served | Fallback |
| --- | --- | --- | --- | --- |
| 0:00 | Open `http://localhost:3000/` at 1440×900 | "Moving USDC to Arc is a burn, an attestation wait, and a mint. ArcRoute is a read-only preflight desk for that route — no wallet, no keys." | R1, R8 | Screenshot `01-desktop-1440.png` |
| 0:20 | Planner: switch source to Ethereum Sepolia, then Base Sepolia; change amount 100 → 0.03; switch Fast → Standard | "Fees come live from Circle's Iris sandbox per source domain; the estimate uses exact micro-USDC math and is labelled a reference, not a live quote. Fast costs 0.325 bps from Base, 0.25 from Ethereum; Standard is 0 bps. Timings are Circle's source-family references, not testnet guarantees." | R2, R3, R4 | If fee API fails, show Fast error + Retry (`41`) and Standard documented fallback (`42`) |
| 1:00 | Type an invalid amount such as `1,000` or `0` | "Validation is inline and names the fix; nothing is sent." | R4 | Screenshot `03-planner-invalid.png` |
| 1:15 | Scroll to Tracker; press **Load sample tx** | "This is one real Base Sepolia → Arc Testnet transfer, used only as a labelled sample. Pressing the button still runs a live Iris lookup across the four source domains." | R6, R7 | Screenshot `07-tracker-sample-complete.png` |
| 1:50 | Point out Complete + Sample stamps, decoded amount/fee, Arc mint tx, Iris JSON link; switch to Message hash and load the pending probe (if type/paste) | "Complete here means Circle's attestation is complete, not proof of mint — the mint transaction is shown separately. Message-hash lookups use the documented V1 endpoint and show status only." | R6, R7, R8 | Screenshot `08-tracker-message-pending.png` |
| 2:20 | Type an invalid hash, then a valid-format unknown hash | "Invalid input is caught before any network call. Not-found is distinct from an API error and keeps the input." | R6, R7 | Screenshots `05`, `06` |
| 2:40 | Arc panel: press Refresh | "Arc Testnet's chain ID 5042002 and latest block come from the official RPC, server-side, with no polling. The public RPC can flake; if refresh fails, the last good reading is kept and clearly labelled Stale with both timestamps." | R5 | If a real failure occurs, use it; otherwise show `49-arc-stale.png` |
| 3:10 | Briefly show Route mechanics / Arc notes / Sources; mention tests, Lighthouse, and honest gaps | "Every claim links to Circle or Arc docs accessed 2026-12-31. 72 unit tests, 95/23/48 browser checks, slop scan clean, Lighthouse mobile 83/perf with TBT disclosed — lab only, no field data." | R8, R10–R14 | `docs/evidence/verification.md` |

## Deliverables checklist

Assessed against the brief (no external event requirements were provided). "N/A" means the brief explicitly excludes it or no event asked for it.

| Deliverable | Status | Notes |
| --- | --- | --- |
| README: what, why, how to run | Present | `README.md` |
| README: setup verified on a clean environment | Partial | Verified in-place, not from a fresh clone |
| README: architecture explanation | Present | `README.md` Architecture section |
| README: env var documentation | Present | `.env.example` explains no secrets are needed |
| Screenshots / visual evidence | Present | 45 PNGs in `docs/evidence/` (43 local build + 2 hosted) + Lighthouse JSON + E2E result JSON |
| Demo video within length limit | Not produced | Brief did not require a video; local walkthrough script above |
| Pitch outline (problem, solution, how, why, ask) | Not produced as a separate file | Brief did not request a pitch deck; README + `docs/spec.md` cover problem/solution/architecture |
| Slide deck | Not produced | Not requested |
| Deployed URL live | Present | https://arcroute-three.vercel.app — Vercel production deployment, checked publicly on 2026-12-31 |
| Repository accessible at required visibility | Present (public) | https://github.com/vincentofweb3/arcroute — public, `main` branch; pushed 2026-12-31 |
| Submission form completed | Not applicable | No event form exists in this task |
| Team and track fields | Not applicable | No event exists in this task |
| Deadlines/timezone confirmed | Not applicable | No event exists in this task |

## Pitch outline

- **Problem (1 sentence):** A CCTP transfer to Arc spans a burn, a mode-dependent Circle attestation wait, and a mint, and users currently have to stitch together several docs and raw API calls before they know what will arrive and how long it may take.
- **Solution (2–3 sentences):** ArcRoute is a read-only preflight desk that prices a CCTP V2 route from four testnets to Arc using live Iris sandbox fees, shows the Burn → Attest → Mint rail with labelled timing references, tracks a burn from source tx or message hash, and shows live Arc Testnet chain ID and block height with honest stale/error handling.
- **How it works (plain language):** A Next.js App Router page with three client islands calls its own server routes; those routes call Iris sandbox and Arc's public RPC with allowlisted inputs, bounded timeouts and source-keyed retries, returning live data or explicit errors. Fee math is exact integer micro-USDC; no wallet, keys or persistence exist.
- **Why this and not the obvious alternative:** A bridge widget asks for a wallet before showing anything and often hides failure states; ArcRoute shows the fee, the estimate, the timing and the upstream state first, cites every source, and never fabricates a fallback number.
- **Rubric criteria addressed:** No external rubric exists; the brief's requirements R1–R17 are mapped in `docs/traceability.md`.
- **Built and verified in:** One working session on 2026-12-31; local scope with 72 unit tests, 95/23/48 browser assertions, Lighthouse lab runs, and recorded known gaps.
- **What is next after the hackathon:** Measure CrUX/INP on the live deployment, re-run Lighthouse and the full browser suite against the hosted URL, connect automatic GitHub→Vercel deploys, add committed Playwright specs + CI, cross-browser/screen-reader passes, exercise WCAG 1.4.12 text spacing, and evaluate a second RPC endpoint if Arc publishes one.

## Submission preflight

No submission is being made from this repository as delivered (no event details). The public repo, live deployment, README and demo flow exist; a walkthrough video, pitch deck, submission form and any event-specific requirements do not. Video and submission items have not been claimed as done.

| Preflight item | Status now |
| --- | --- |
| Every link in the form opens | N/A — no form exists |
| Deployed URL loads clean from a fresh browser | Verified 2026-12-31 — anonymous curl 200 + scripted Chromium smoke pass on https://arcroute-three.vercel.app (0 console errors) |
| Repo visibility as required | Public at https://github.com/vincentofweb3/arcroute |
| Video plays, unlisted/public, fits limit | Not produced |
| README renders with no broken images/relative links | Verified only by local file existence; render on GitHub/GitLab not tested |
| Screenshots current and free of fake proof | Verified — captured from final build |
| README/pitch claims match verified reality | Verified against `verification.md` |
| No secrets, `.env`, or keys in git history | Verified at commit time (single initial commit; `.gitignore` excludes env files) |
| Demo flow tested one final time end to end | Verified locally before shutdown (see `verification.md`) |
| Submission confirmed with timestamp | N/A — nothing submitted |
| Confirmation receipt saved | N/A — nothing submitted |

# Part C — Final readiness review (Stage 10)

| # | Area | Check | Status | Action needed |
| --- | --- | --- | --- | --- |
| 1 | Compliance | Every mandatory criterion met | Partial | Brief requirements R1–R17 covered; no official event rubric exists to check against |
| 2 | Compliance | Eligibility, team size, tech requirements satisfied | N/A | No event supplied |
| 3 | Compliance | Repo visibility and required files in place | Pass | Public GitHub repo https://github.com/vincentofweb3/arcroute; README + docs + evidence committed |
| 4 | Functionality | Every primary journey works end to end | Pass | — |
| 5 | Functionality | External failure paths handled visibly | Pass | Verified live + mocked; watch upstream volatility during live demos |
| 6 | Quality | Build and tests pass with real output | Pass | 72 unit tests; lint/typecheck/build pass |
| 7 | Quality | No secrets or credential leaks | Pass | No keys/wallets; `.env*` ignored; `.env.example` comments only |
| 8 | Quality | Code is maintainable, no leftover debug code | Pass | Small pure libs, typed routes; no debug logging in app code |
| 9 | Quality | Error states and edge cases handled | Pass | Inline validation, retries, stale snapshot, distinct error panels |
| 10 | Rubric | Matrix complete, no silent omissions | Pass | Brief-based matrix R1–R17 in `docs/traceability.md` |
| 11 | Rubric | High-weight criteria demonstrably covered | Pass | All core journeys tested; Lighthouse/scan evidence recorded (no external weights exist) |
| 12 | Rubric | Gaps recorded and consciously accepted | Pass | Gap register in `docs/traceability.md` |
| 13 | Documentation | README lets a stranger run the project | Pass | Prerequisites, commands, env notes; caveat: clean clone not tested |
| 14 | Documentation | Architecture explained | Pass | README architecture + file tree |
| 15 | Documentation | `.env.example` present and accurate | Pass | States no secrets needed; fixed public endpoints documented |
| 16 | Reproducibility | Clean clone reproduces the demo | Partial | Not exercised from a fresh clone |
| 17 | Demo | Script complete with fallbacks | Pass | Part B script above with screenshot fallbacks |
| 18 | Demo | Rehearsed at least once, timed | Partial | Journeys exercised repeatedly; timed spoken rehearsal not performed |
| 19 | Demo | Network fallback prepared | Pass | Screenshots of all states; stale behavior observed live |
| 20 | Submission | All deliverables attached and correct | N/A | No submission exists |
| 21 | Submission | All links verified live | Partial | Source URLs, GitHub repo and Vercel URL verified 2026-12-31; rendered README links on GitHub and submission-form links do not exist yet |
| 22 | Submission | Submitted before deadline, confirmation saved | N/A | No deadline/event |
| 23 | Product craft | Five-line direction applied; sections each have a job | Pass | Frozen in `docs/spec.md`; warm-paper drafting manifest + arc motif |
| 24 | Product craft | Primary journey inspected in real browser at 1440px and 390px | Pass | Core/responsive suites + screenshots + MCP pass |
| 25 | Product craft | Loading/empty/error/success states verified where applicable | Pass | 23/23 states suite + screenshots |
| 26 | Product craft | Keyboard path, focus, names/labels, headings, contrast baseline verified | Pass | 48/48 responsive suite; Lighthouse a11y 100 |
| 27 | Product craft | No unresolved slop signals; one icon set; no generic gradient/glow/glass/emoji chrome | Pass | High looping-motion fixed; final scan in `verification.md` §6; custom inline icon set |
| 28 | Credibility | Metrics, charts, logos, testimonials, badges verified or removed/labelled demo | Pass | No invented proof; live/reference/sample labelled; no logos beyond ArcRoute wordmark |
| 29 | Credibility | Copy is specific, edited, hype-free; no placeholder text or dead controls | Pass | Copy audited against research log; all controls act; "Reference estimate" wording |
| 30 | Packaging | README screenshots and demo path reflect current working build | Pass | 43 final-build screenshots + 5 JSON reports; README figures corrected to match reports |

## Unresolved issues

| Issue | Severity | Blocks submission? | Fix | Est. hours | Owner |
| --- | --- | --- | --- | --- | --- |
| No official event rubric or submission requirements | High (for a real submission) | Yes, for any external event | Paste official criteria into `docs/traceability.md` and re-check | 0.5 | Project owner |
| Mobile Lighthouse lab LCP 2.8 s / TBT 480 ms (Perf 83) | Medium | No | Profile main thread, trim client JS / preload critical font, re-measure; or accept with disclosure | 2–4 | Front-end owner |
| No CrUX field data; hosted Lighthouse/full browser suite not re-run | Medium | No | Run Lighthouse + full Playwright suite on the Vercel URL; revisit after real traffic accumulates | 1–2 | QA |
| No cross-browser, real-device, or screen-reader testing | Medium | No | Run Firefox/WebKit + NVDA/VoiceOver on the live URL | 2–3 | QA |
| E2E suites live outside repo; no CI; Vercel Git auto-deploy not connected | Medium | No | Add Playwright specs, CI workflow, and `vercel git connect` | 2–3 | Front-end owner |
| Clean-clone install not tested | Low | No | Clone into a fresh directory, `npm ci`, run checks | 0.5 | Project owner |
| No demo video / pitch deck | Low (not requested by brief) | Only if event requires | Record 3–4 min walkthrough; create deck | 2–3 | Project owner |
| Desktop CLS 0.04 not diagnosed | Low | No | Trace layout shift source or leave as within-threshold observation | 0.5 | Front-end owner |
| Dependency audit not run | Low | No | Run `npm audit` in an environment with registry audit access | 0.25 | Project owner |
| Public Arc RPC / Iris volatility | Medium | No (handled in UI) | Keep fallback screenshots; retry on stage; re-check before demo | 0.25 | Demo operator |

No Critical issue remains within the brief's local, read-only scope.

## Prioritized final action plan

1. **Blocking compliance gaps:** obtain and map the official rubric/event rules before any real submission.
2. **Broken core functionality:** none known at final run.
3. **Unverified P0 features:** none within the brief's scope; clean-clone reproducibility and cross-browser/screen-reader checks are the main unverified areas.
4. **Documentation accuracy:** completed in this pass (README, verification, traceability, readiness reflect final runs; Lighthouse single-run wording corrected).
5. **Demo and submission packaging:** record walkthrough video, create deck, connect automatic GitHub→Vercel deploys, then run the submission preflight.
6. **Optional improvements:** mobile performance pass, committed Playwright specs + CI, WCAG 1.4.12 check, desktop CLS diagnosis.

## Readiness verdict

**Ready with known gaps** — for the brief's local, read-only scope, now with a public GitHub repository (https://github.com/vincentofweb3/arcroute) and a live Vercel deployment (https://arcroute-three.vercel.app) that passed anonymous HTTP/API and desktop + 390px browser smoke checks. It is **not** ready to submit unchanged to an external hackathon: there is no official rubric, demo video or drive link, no clean-clone reproduction run, no hosted Lighthouse/CrUX/INP measurement, no cross-browser/screen-reader verification, no committed E2E specs/CI, and mobile local lab performance is below the "good" LCP/TBT thresholds. No claim is made about winning chances or external judging.
