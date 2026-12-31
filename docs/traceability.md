# Requirement Traceability Matrix

**Scope note:** no official hackathon rubric or event page was supplied with this brief, so this matrix maps the **task brief's stated requirements** (not an external scoring sheet, and no weights are invented). Status terms follow the template: `Implemented + verified`, `Partial`, `Not applicable (justified)`.

## Part A — Requirement coverage matrix

| # | Requirement (from brief) | Feature | Code location | Verification evidence | Demo moment | Status |
| --- | --- | --- | --- | --- | --- | --- |
| R1 | Next.js App Router + TypeScript landing page and read-only interactive preflight tool | App shell, five sections, three client islands | `src/app/page.tsx`, `src/app/layout.tsx`, `src/components/*` | `npm run build` exit 0; Playwright core 95/95; screenshots `01`, `10`, `14` | 0:00 | Implemented + verified |
| R2 | Planner: ≥3 CCTP testnet sources verified from Circle docs, amount input, Fast vs Standard | Four sources (Base, Ethereum, Arbitrum, OP Sepolia) + fixed Arc Testnet destination; mode radio cards | `src/lib/chains.ts`, `src/components/Planner.tsx` | `tests/chains.test.ts` (mapping); core checks for all 4 sources × domains/chain IDs/fees/timing; live sandbox fee probes | 0:15 | Implemented + verified |
| R3 | Planner: estimated fee/receive, attestation-time framing, Burn → Attest → Mint steps | BigInt micro-USDC estimate ledger, timing reference row, route rail | `src/lib/planner.ts`, `src/components/Planner.tsx` | `tests/planner.test.ts` (incl. 100 @ 0.325 → 99.99675; 0.03 → 0.029999); core checks for 4 sources + Standard; screenshot `01` | 0:15 | Implemented + verified |
| R4 | Planner: bad-input validation, clearly labelled reference estimate + assumptions + source link | Inline `role="alert"` errors with `aria-invalid`/`aria-describedby`; "Reference estimate" / "Not a live quote" stamps; provenance URL + UTC read time + caveat + "How Circle sets fees" link | `src/lib/planner.ts`, `src/components/Planner.tsx` | Core invalid cases (empty, abc, 1,000, 0, -5, 7 decimals, >1,000,000) + `.5` and `1000000` edges; states: loading, 502 error, malformed payload, retry; screenshots `03`, `40`, `41` | 0:20 | Implemented + verified |
| R5 | Live Arc panel: real chain ID + latest block from official Arc RPC, server-side, manual refresh, loading/stale/error states | `ArcNetworkPanel` + `/api/arc/network`; sequential `eth_chainId` → `eth_blockNumber`, verify chain 5042002, no polling | `src/lib/arc.ts`, `src/app/api/arc/network/route.ts`, `src/components/ArcNetworkPanel.tsx` | `tests/arc.test.ts` (10 tests incl. retry/backoff/exhaustion/chain mismatch); core checks (live chain ID, block, manual refresh, no polling over 3.2 s); states checks (loading, 502 error, Retry, refreshing, stale, Retry refresh); screenshots `09`, `46`–`49` | 0:40 | Implemented + verified |
| R6 | Tracker: Circle message hash or source tx hash queried server-side via documented Iris API | Mode radio + hash input; `/api/cctp/attestation`; V2 messages for tx, V1 attestations for message hash | `src/lib/iris.ts`, `src/lib/validation.ts`, `src/app/api/cctp/attestation/route.ts`, `src/components/Tracker.tsx` | `tests/iris.test.ts`, `tests/validation.test.ts`; core live checks (sample tx complete, pending message hash, zero-hash 404, input edit resets); states checks (loading, 502, 504, mismatch, network, retry) | 0:55 | Implemented + verified |
| R7 | Tracker: pending, complete, not-found, invalid-input, loading, API-error states; one clearly labelled sample | Six distinct states + "Sample transaction" tag; sample runs live lookup, never pre-baked | `src/components/Tracker.tsx`, `src/lib/chains.ts` (`SAMPLE_TRANSFER`) | Core checks for idle, empty/invalid, 404 not-found, sample complete, message pending; states checks for loading + errors; screenshots `04`–`08`, `44`, `45` | 0:55 | Implemented + verified |
| R8 | Accurate explainers on CCTP V2 burn-and-mint, Fast vs Standard, Arc facts with source links; no invented proof/metrics | Mechanics steps, comparison table, Arc field notes, method & sources section, 12 primary links | `src/app/page.tsx`, `src/lib/content.ts`, `src/lib/chains.ts` | Copy cross-checked against `docs/research.md` (R1–R14); link/href audit (all external links `target=_blank` + `rel` + announcement, anchors resolve); screenshots `11`–`13` | 1:25 | Implemented + verified |
| R9 | Complete loading/empty/error/success/disabled/partial states; demo fallback only after visible failure | Static loading states with `aria-busy`, disabled buttons in flight, Retry actions, stale state, Standard fallback only on fee failure, no pre-baked success | `Planner.tsx`, `Tracker.tsx`, `ArcNetworkPanel.tsx` | States script: 23/23 (mocked 502/504/malformed/network + retry); slop scan reviewed | 1:10 | Implemented + verified |
| R10 | Research first from primary sources; record every source URL + access date in `docs/research.md` and README; verify chain IDs/domains/RPCs/addresses/decimals/fees/timings/API shapes | 14 numbered primary sources + live probes | `docs/research.md`, `README.md`, `src/lib/chains.ts` | `docs/research.md` tables; unit tests assert registry values; live API probes recorded 2026-12-31 | — | Implemented + verified |
| R11 | Install, lint, typecheck, unit tests, production build; unit tests for planner math/validation, chain/domain mapping, API error handling | 5 Vitest files | `tests/planner.test.ts`, `tests/validation.test.ts`, `tests/chains.test.ts`, `tests/iris.test.ts`, `tests/arc.test.ts` | `npm test`: 72/72; lint/typecheck/build pass (see verification.md) | 1:40 | Implemented + verified |
| R12 | Production server + Playwright browser verification at 1440×900, 390×844, 320px, 200% zoom; primary journey, invalid input, tracker invalid/sample, refresh, simulated API failure/fallback; zero console errors on core path; keyboard Tab/Enter/Escape + visible focus; screenshots in `docs/evidence/` | Three scripted Playwright suites + Playwright MCP session | Scripts stored outside repo in `/tmp/opencode`; results JSON summary in `docs/evidence/verification.md`; screenshots `01`–`49` | Core 95/95, states 23/23, responsive/a11y 48/48 (assertions listed in verification.md); MCP re-check recorded in verification.md | 1:40 | Implemented + verified |
| R13 | Run `slop-scan --strict`; fix highs or justify false positives | Design pass removed looping spinner; static loading states | `src/app/globals.css`, components | `slop-scan --strict` exit 0: "No heuristic slop signals found in 32 file(s)." (earlier `[high] looping-motion` fixed by removing the spinner) | 1:50 | Implemented + verified |
| R14 | Performance measurement with Lighthouse CLI if runnable; record preset, conditions, LCP/CLS/TBT-or-INP lab values; explicitly no CrUX field data | Lighthouse 11.7.1 installed outside repo; one mobile + one desktop run | `docs/evidence/lighthouse-mobile.json`, `lighthouse-desktop.json`, verification.md | Single run per preset with full conditions/audits recorded; CrUX explicitly unavailable (local origin) | 1:55 | Implemented + verified |
| R15 | `docs/evidence/verification.md`, `docs/readiness.md`, `docs/traceability.md`, `README.md` with screenshots/source links/limitations | Documentation set | `docs/**`, `README.md` | Files exist and reflect final runs; screenshots current (captured from final production build) | 2:00 | Implemented + verified |
| R16 | Stop dev/prod servers; leave working tree clean (git repo/commit) | Git repository with initial commit, `.gitignore` excludes `node_modules`, `.next`, `*.tsbuildinfo` | `.gitignore`, working tree | `git status` clean after commit; ports 3000/3001 freed (recorded in verification.md) | — | Implemented + verified |
| R17 | Constraints: work only in project dir; do not modify `~/.config/opencode`, skills, MCPs; no subagents; no paid services/secrets/wallet/transactions; minimal deps; read-only public data; `npm run dev` + build/start; load skills; Context7 before integration; one bounded visual pass; frozen direction; no questions; assumptions recorded. Deployment was out of scope for the initial brief and was requested later in R18. | Process + dependency footprint | `package.json`, `docs/decisions.md`, `docs/spec.md` | Runtime deps: Next, React, React DOM, 2 Fontsource packages. No `.env`, keys, wallet libs. Assumptions in decisions.md; Context7 check in research.md; direction frozen after first pass. | — | Implemented + verified (see gaps for what cannot be verified from the repo alone) |
| R18 | Follow-up request: push to GitHub and provide a live link | Public GitHub repository + Vercel production deployment | `.gitignore`, `.vercel` ignored; `README.md` live links | `gh repo create` + `git push` → https://github.com/vincentofweb3/arcroute; `vercel deploy --prod` → https://arcroute-three.vercel.app; anonymous curl home/fees/Arc/tracker 200; scripted Chromium hosted smoke pass at 1440×900 and 390×844 with 0 console errors; screenshots `15`, `16`; `verification.md` §8 | — | Implemented + verified (hosted Lighthouse/full suite not re-run) |

## Part B — Evidence index

| Evidence ID | Claim it proves | Requirement | Type of evidence | Location |
| --- | --- | --- | --- | --- |
| E1 | Planner live estimate, Fast/Standard, four sources, validation | R2–R4 | Screenshot + scripted assertions | `docs/evidence/01-desktop-1440.png`, `02-planner-standard.png`, `03-planner-invalid.png` |
| E2 | Live Arc chain ID + block + manual refresh + no polling | R5 | Screenshot + assertions | `docs/evidence/09-arc-panel.png`; core results |
| E3 | Tracker complete / pending / not-found / invalid / sample label | R6–R7 | Screenshots + assertions | `07-tracker-sample-complete.png`, `08-tracker-message-pending.png`, `06-tracker-not-found.png`, `05-tracker-invalid.png` |
| E4 | Loading, error, fallback, stale, recovery states | R9 | Screenshots + route-interception assertions | `40`–`42`, `44`–`49` |
| E5 | Responsive + zoom + 200% text + focus + table scroll | R12 | Screenshots + assertions | `20`–`39`, `14-mobile-390-full.png` |
| E6 | Unit coverage of math/validation/registry/upstream error mapping | R11 | Test run | `tests/*.test.ts`; 72/72 |
| E7 | Slop scan clean | R13 | CLI output | verification.md |
| E8 | Lab performance + a11y/best-practices/SEO scores + conditions | R14 | Lighthouse JSON (one run per preset) | `docs/evidence/lighthouse-mobile.json`, `lighthouse-desktop.json`, run details in verification.md |
| E9 | Sources, dates, verified registry, fee formula, agent-instruction note | R8, R10 | Research log | `docs/research.md`, README |
| E10 | State/architecture/design direction and decisions | R8, R17 | Spec + decision log | `docs/spec.md`, `docs/decisions.md` |
| E11 | Public GitHub repo and hosted Vercel deployment work anonymously; live fees/Arc/tracker on hosted URL; zero console errors in hosted smoke pass | R18 | curl + scripted Chromium + screenshots | `15-vercel-live-desktop.png`, `16-vercel-live-mobile-390.png`, `verification.md` §8 |

## Part C — Demo moment map

| Order | Moment | Requirements served | What is on screen | Failure fallback |
| --- | --- | --- | --- | --- |
| 1 | Hook | R1, R8 | Hero: "Know what arrives on Arc before you burn." Planner visible in first viewport at 1440×900 | Static screenshot `01-desktop-1440.png` |
| 2 | Core flow — plan | R2–R4 | Change source, amount, Fast ↔ Standard; read fee, receive, attestation window, route rail | Screenshot `02-planner-standard.png`; if Iris fails, show the deliberate "Fast fee unavailable" + Standard fallback screenshots `41`/`42` |
| 3 | Core flow — track | R6, R7 | Click **Load sample tx** → live Complete result with amount, fee, mint tx, links; then Message hash → pending probe | Screenshots `07`, `08`; if Iris or a specific message changes, use screenshots and live 404/error states `06`, `45` |
| 4 | Differentiator — Arc live + stale handling | R5 | Arc panel Live chain ID 5042002 + block; press Refresh; explain retry/stale design | Screenshot `09-arc-panel.png`; simulated failure screenshot `49-arc-stale.png` |
| 5 | Mechanics + proof | R8, R10–R14 | Arc notes, source list, test count, slop scan output, Lighthouse table with conditions | `docs/evidence/verification.md`, Lighthouse JSON |

## Part D — Gap register

| Gap | Requirement | Why unresolved | Impact | Cheapest fix | Est. hours |
| --- | --- | --- | --- | --- | --- |
| No official event rubric | R15 / readiness compliance items | No event page or rubric was provided | P1 for a real submission — cannot claim compliance against unknown criteria | Paste official criteria into traceability Part A | 0.5 h |
| Hosted Lighthouse / full state matrix / CrUX not run on the Vercel URL | R18, R14 | Deployment happened after local verification; only an anonymous HTTP/API + desktop/390px smoke pass was run on the live URL | P2 — hosted behavior/performance beyond smoke is unmeasured | Run Lighthouse + full Playwright suite + CrUX/INP on https://arcroute-three.vercel.app | 1–2 h |
| No cross-browser / screen-reader / real-device runs | R12 accessibility breadth | Only Chromium 1255 via Playwright and Lighthouse headless were available; no NVDA/VoiceOver/Safari/Firefox in this environment | P1 — some a11y/browser issues could remain | Run axe + NVDA/VoiceOver + Firefox/Safari on the deployed URL | 2–3 h |
| WCAG 1.4.12 text-spacing override not exercised | R12 | Only 200% zoom equivalent and 200% root text were tested | P2 — low risk, fixed-rem layout | Inject the bookmarklet CSS and check reflow | 0.5 h |
| Third-party API volatility | R2, R5–R7 | Iris sandbox fees/statuses and Arc RPC are live and can change or be temporarily unavailable; public Arc RPC was intermittently flaky from this network | P1 — live demo can hit an error state; the UI handles it visibly | Record a short demo video / use state screenshots as fallback; consider a second verified RPC endpoint if Circle/Arc publish one | 1–2 h |
| Lighthouse mobile lab: Perf 83, LCP 2.8 s, TBT 480 ms | R14 performance aspiration | Framework hydration + client components under 4× CPU throttling; no further optimization pass after measurement | P2 — lab mobile LCP is slightly above 2.5 s and TBT is above 200 ms ("needs improvement") | Profile main-thread work, trim client bundle or preload critical font, or accept with disclosure | 2–4 h |
| E2E scripts not stored in repo / no CI | R11–R12 | Scripts were kept in `/tmp/opencode` for this task and are summarized in verification.md | P2 — harder to reproduce automated checks from a clean clone | Add Playwright as a dev dependency and commit specs | 2–3 h |

No P0 gaps remain for the local, read-only scope in the brief.

## Part E — Prioritization

1. **Blocking compliance gaps:** none known for the stated scope; obtain the official rubric before any real submission.
2. **P0 MVP path:** complete and verified locally.
3. **High-weight scored criteria:** live planner/tracker/Arc panel and states are verified locally and smoke-verified on the live Vercel URL; remaining credibility work is re-running Lighthouse/Playwright on the hosted URL and collecting CrUX/INP after real traffic.
4. **Test and verification:** add committed E2E specs and CI; cross-browser + screen-reader pass.
5. **Submission deliverables:** README, verification, readiness, traceability, screenshots, JSON reports, public GitHub repo and live URL are present; video, pitch deck and official submission details are not part of this brief.
6. **Optional polish:** reduce mobile TBT; add 1.4.12 text-spacing check.

## Part F — Prohibited claims check

- No numeric score, ranking, or win probability is claimed.
- No judge/organizer preference is attributed to any technology.
- Every `Implemented + verified` row above references an actual command, assertion count, screenshot, or JSON report in this repository.
- Gaps are listed rather than dropped.

## Stage 8 exit check

- Done — every requirement in the supplied brief appears in Part A (R1–R17), plus the user's follow-up push/deploy request as R18.
- Done — every `Implemented + verified` entry traces to a real run, test, or artifact; the Lighthouse entry reflects one run per preset, not repeated medians.
- Done — gaps recorded with impact and a cheapest-fix estimate.
- Done — demo moments mapped with fallbacks; live-demo volatility called out.
