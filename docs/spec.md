# ArcRoute — Specification and Build Plan

Access date for all external sources in this document: **2026-12-31**.

## One-line pitch

> For developers and treasury operators moving testnet USDC onto Arc, **ArcRoute** is a read-only preflight desk that prices a CCTP V2 route, shows what Arc is doing right now, and tracks a burn from source transaction to Arc mint. Unlike a bridge widget that asks for a wallet before showing anything, it explains the route, the fees, and the wait first — with sources and live public data.

## Problem statement

- **Problem:** A CCTP transfer is not one click. It is a burn on a source chain, a Circle attestation after a mode-dependent finality threshold, and a mint on Arc. Users have to know which source networks support Fast Transfer, how the Fast fee is deducted, how long attestation may take, and how to read an Iris response when an attestation is not ready.
- **Who has it:** Developers integrating USDC flows on Arc and treasury operators testing a transfer before committing funds.
- **What they do today instead:** Read several Circle and Arc documentation pages, call Iris endpoints by hand, and guess at total receive amounts.
- **Cost of the status quo:** Mis-set `maxFee`, confusion between zero protocol fee and zero total cost, and "is it stuck?" support churn while waiting for finality.
- **Why this challenge cares:** It demonstrates accurate use of CCTP V2, Iris, and Arc while remaining honest about what is live, what is an estimate, and what is out of scope.

## Personas

| Persona | Role | Need | Success looks like |
| --- | --- | --- | --- |
| Primary | Protocol or app developer preparing a testnet USDC transfer to Arc | Understand source support, fee math, and attestation wait before writing contract calls | Sees a route plan with amount, fee, receive estimate, and timing, then tracks the real burn on Iris |
| Secondary | Treasury or operations reviewer | Confirm the transfer state and Arc network liveness without connecting a wallet | Reads a complete/pending stamp, sees source and destination transaction links, and checks Arc's chain ID and block height |

## Value proposition

- **Core value delivered:** A single read-only page that turns CCTP V2 + Arc docs into a working route planner, live network check, and Iris tracker.
- **Measurable outcome for the user:** In under a minute, a user can compare Fast vs Standard fees and waits, calculate net receive for a specific amount, and resolve a testnet burn's attestation status.
- **Rubric criteria served:** Functionality/complete journey (30), Circle/Arc/CCTP accuracy and primary sources (20), product/UX craft and copy (20), WCAG 2.2 AA basics (15), performance/evidence/honest reporting (15).
- **Demo boundary:**
  - **Live:** Iris sandbox fee API, Iris sandbox message and attestation lookups, Arc Testnet RPC `eth_chainId` and `eth_blockNumber`, all called server-side.
  - **Reference estimate:** Planner fee and receive math apply the live minimum fee rate to the entered amount; exact fee is set at attestation. Attestation windows come from Circle's published source-chain-family averages.
  - **Sample:** One real, publicly verifiable Base Sepolia → Arc Testnet burn hash is offered as a clearly labelled sample. Loading it still performs a live Iris lookup; no result is pre-baked.
  - **Out of scope:** Wallet connection, transaction signing, private keys, bridging, mainnet funds, analytics, accounts, deployment.

## Design direction (five lines, frozen)

- **Product:** A preflight desk for moving testnet USDC from CCTP source chains onto Arc, for developers and treasury operators who want the route to clear without surprises.
- **Character:** precise, calm, ledger-like.
- **World:** A treasury operations manifest laid on warm drafting paper, with technical annotations and stamped outcomes.
- **Moments:** The route rail (source → burn → attest → mint → Arc) and the live Arc telemetry card get the richest visual treatment.
- **Signature:** A thin semicircular arc with node ticks, repeated in the wordmark, the route track, and the status stamps.

### Visual guardrails derived from the direction

- Warm paper neutral ramp (`#F3EFE6` page, `#FBF8F1` sheet, `#171B1B` ink), one decorative accent (burnished signal orange), semantic green/red only for status.
- Display/body: Instrument Sans Variable; data, hashes, timestamps, and labels that read like ledger entries: JetBrains Mono Variable. Both self-hosted through Fontsource.
- Paper sheet cards with 1px ink borders and a small offset paper shadow; no glow, no glass, no gradient text, no blob backgrounds, no emoji, no generic icon library.
- One custom inline line-icon set (1.75 stroke) plus the arc motif.
- Dotted leader lines for fee breakdown rows; stamp-style labels for "Reference estimate" and lookup outcome.
- Motion limited to short hover/focus color transitions, disabled under `prefers-reduced-motion`. Loading states are explained with explicit text, stamps, `aria-busy`, and disabled controls rather than looping animations (also keeps `slop-scan --strict` clean).

## Core user journeys

### Journey 1 — Plan a route (primary)

1. Land on the page; the hero states the job and the planner is immediately visible on desktop.
2. Choose a source testnet (Base Sepolia default, Ethereum Sepolia, OP Sepolia, or Arbitrum Sepolia), enter a USDC amount, and pick Fast or Standard.
3. Read the reference estimate: fee, estimated receive, Circle attestation window, and the Burn → Attest → Mint rail. The Fast fee rate is read live from Iris; Standard shows its documented zero protocol fee.
4. Correct any invalid amount inline; recover from a fee API failure with Retry.

### Journey 2 — Track a transfer

1. Choose Source tx hash or Circle message hash, enter a 0x-prefixed 32-byte hash, or load the labelled sample transaction.
2. Submit to the server-side tracker, which queries Iris.
3. Read a complete or pending stamp, decoded amount/fee, source and Arc mint transaction links (tx lookup), or attestation status (message hash lookup). Not-found and upstream-error states preserve input and offer a retry.

### Journey 3 — Check Arc and learn the mechanics

1. Read the live Arc Testnet panel; refresh manually. A failed refresh keeps the last good reading and labels it stale.
2. Use the Fast vs Standard table and Arc notes to understand why the estimate behaves as it does, with links to primary sources.

## Section / screen job map

| Section / screen | Job | Real data, content, or artifact | Primary action | States needed |
| --- | --- | --- | --- | --- |
| Header | Orient and navigate | Wordmark, section anchors | Jump to Planner / Tracker | Default, focus-visible |
| Hero copy | Understand the product's job and boundary | Specific headline, read-only promise, route facts | Plan a transfer / Track a transfer | Default |
| Route planner | Decide and calculate | Chain registry from Circle docs; live Iris fee response; integer micro-USDC math; Circle timing reference | Change source, amount, mode | Loading fee, success, invalid amount (empty, zero, negative, non-numeric, >6 decimals, >1,000,000), fee API error + retry |
| How the route clears | Understand CCTP V2 | Burn/Attest/Mint explanation; Fast vs Standard comparison; fee mechanics | Read and follow source links | Static (no async) |
| Tracker | Act / verify | Live Iris V2 tx lookup or V1 message-hash attestation lookup | Track transfer / load sample / retry | Idle/empty, loading, invalid input, complete, pending, not found, upstream error |
| Arc network panel | Verify live network | Official Arc Testnet RPC chain ID + latest block + fetched timestamp | Refresh | Initial loading, success, refreshing (disabled button), stale with last good data, initial error + retry |
| Arc notes | Understand Arc differences | USDC gas, 18 vs 6 decimals, 20 Gwei floor, sub-second finality | Read sources | Static |
| Method & sources | Audit claims and boundaries | Live/reference/out-of-scope boundary; dated source list; sample explorer link | Open primary sources | Static |
| Footer | Close and disclaim | Independence and read-only notice | Back to top (optional) | Default |

## State matrix

| Surface | Loading | Empty / idle | Error | Success | Disabled / partial |
| --- | --- | --- | --- | --- | --- |
| Fee fetch | Result values show `—`; status line "Reading Circle's fee API…"; `aria-busy` | N/A (default source is selected; fee auto-fetches) | Alert inside result: cannot estimate Fast fee; values remain `—`; Retry button | Fee rate, receive, attestation window, provenance with UTC read time | Retry disabled while retrying; Standard mode works from documented zero fee if Fast fee data is unavailable |
| Amount input | N/A | Empty shows "Enter an amount to plan." | Specific inline message; `aria-invalid`; input preserved; estimate shows `—` | Estimate updates as input becomes valid | N/A |
| Tracker | Result area shows static "Checking Circle Iris…" text (no spinner); submit and sample buttons disabled; `aria-busy` | Idle panel explains the two hash types and supported source testnets | Inline invalid hash message; not-found panel; upstream-error panel with Retry | Complete or pending stamp with decoded fields or attestation status | Buttons disabled only while a request is in flight; editing input or switching lookup mode cancels an in-flight request and resets to idle |
| Arc panel | Panel shows static loading text + "Loading" stamp; `aria-busy` | N/A (auto-loads) | Initial failure panel with Retry; refresh failure keeps last success and shows "Stale" plus snapshot/failure timestamps and "Retry refresh" | Chain ID 5042002, latest block, UTC fetch time, "Live" | Refresh disabled/labelled "Refreshing…" during request |

## Responsive and accessibility requirements

- Primary journey checked at 1440×900, 390×844, and 320 CSS px; 200% zoom equivalent (720×450 layout viewport) and 200% root text size.
- No page-level horizontal scroll at 320px or 200% zoom; comparison table may scroll inside its own labelled, keyboard-focusable region.
- Touch targets ≥44px for primary controls and ≥24px for inline links where practical; 4px spacing rhythm.
- Semantic landmarks, one `h1`, ordered `h2`/`h3`, skip link, visible 3:1 focus indicator, labels tied to inputs, errors linked by `aria-describedby` and announced via `role="alert"`, async results announced through status text, reduced-motion support.
- Body text ≥4.5:1; large text and UI boundaries ≥3:1; status never conveyed by color alone (icon + text label).
- Hash strings wrap with `overflow-wrap: anywhere`; numbers use tabular figures; long source names do not collide.

## System architecture

- **Runtime:** Node.js 22.12+, Next.js 16.5.3 App Router, React 19.3.1, TypeScript 5.9.3.
- **Frontend:** Server-rendered landing page with three isolated client components (Planner, Tracker, Arc panel). Plain CSS with custom properties; no UI framework.
- **Backend:** Next.js Route Handlers under `src/app/api/*`, server-only Iris and Arc RPC clients in `src/lib`.
- **Data layer:** None. No database, cookies, or localStorage. Inputs stay in React state; nothing is persisted or logged by the app.
- **External integrations:** Iris sandbox (`https://iris-api-sandbox.circle.com`), Arc Testnet RPC (`https://rpc.testnet.arc.io`). No API key required for these public endpoints; no wallet or contract layer.
- **Auth:** None; everything is public and read-only.
- **Deployment target:** Local `npm run dev` / `npm run build && npm start`; no deployment performed.

```
Browser (client components)
  ├─ GET /api/cctp/fees?source=base-sepolia ──► server ──► Iris /v2/burn/USDC/fees/{src}/26
  ├─ GET /api/cctp/attestation?type=tx|message&hash=… ──► server ──► Iris /v2/messages/{domain} or /v1/attestations/{hash}
  └─ GET /api/arc/network ──► server ──► Arc RPC eth_chainId + eth_blockNumber
```

### Data flow

| Step | Trigger | Call / action | Failure mode | Fallback |
| --- | --- | --- | --- | --- |
| 1 | Planner mounts or source changes | `GET /api/cctp/fees?source=…` → Iris `fees/{src}/26` | Timeout, non-2xx, malformed JSON | Visible fee error + Retry; values stay `—`; Standard mode still uses documented zero fee |
| 2 | User edits planner inputs | Pure client math over parsed micro-USDC and fetched bps | Invalid amount | Inline error naming the fix; estimate disabled |
| 3 | User opens tracker or loads sample | `GET /api/cctp/attestation?type=…&hash=…` | Timeout, non-2xx, Iris 404, malformed response | Distinct not-found or upstream-error panel; input preserved; Retry |
| 4 | Tracker tx lookup | Server tries 4 supported testnet domains in parallel via Iris V2 | All 404/empty → not found; any transport error with no hit → upstream error | Complete/pending panel when found |
| 5 | Arc panel mounts or Refresh | `GET /api/arc/network` → Arc RPC (`eth_chainId` then `eth_blockNumber`, sequential) | Timeout, non-2xx, RPC error, chain ID mismatch (transient network/HTTP/per-attempt-timeout failures retried up to 6 times, 2.5 s cap per attempt, inside an 8 s budget; mismatches/malformed payloads not retried) | Initial error + Retry, or stale last-good reading with snapshot/failure timestamps + Retry refresh |

## Security and privacy

- No secrets, API keys, env vars, or wallet credentials are needed; `.env.example` states this explicitly.
- Server-side validation of `source`, `type`, and hash format before any outbound request. Source is mapped through a fixed allowlist; no user-supplied URL, domain, or path segment reaches upstream systems.
- No user data is stored or sent anywhere except the hash the user explicitly submits to Iris through the server route. No analytics or third-party scripts.
- External requests use fixed HTTPS hosts and bounded timeouts. Responses are treated as untrusted JSON and validated before display.
- Basic security headers in `next.config.ts`; no iframe embedding, MIME sniffing, or referrer leakage.
- Dependency set is small and pinned in `package-lock.json`; no wallet or signing libraries.

## MVP scope

**In scope:** the section job map above, four verified testnet sources, Fast/Standard planner math, live Iris fees, live Arc Testnet panel, tracker for tx hash and message hash, states, tests, docs, browser evidence, accessibility and performance measurement.

**Explicitly out of scope:** wallet connection, real transactions, mainnet bridging, destination chains other than Arc, Forwarding Service, upfront fee quotes, fee comparison with Gateway, price charts, accounts, storage, deployment, analytics, dark mode toggle, localization.

**Deferred unless time allows:** additional CCTP source chains beyond the four planners; automatic polling; copy-to-clipboard for attestations.

## Milestones

| # | Milestone | Timebox | Deliverable | Status |
| --- | --- | --- | --- | --- |
| M1 | Research + spec | 45 min | Dated research, frozen direction, this spec | Complete |
| M2 | Scaffold + pure libs + API routes | 45 min | Next app, chain registry, planner math, Iris/RPC clients, tests | Complete |
| M3 | Functional UI with complete states | 60 min | Hero, planner, route explainer, tracker, Arc panel, sources | Complete |
| M4 | Bounded visual refinement pass | 30 min | Slop audit, responsive polish, accessibility checks | Complete (bounded pass: static loading states, 44px brand target, header wrap at 200% text, placeholder contrast; direction frozen) |
| M5 | Verification + docs | 60 min | Commands, Playwright MCP evidence, Lighthouse, slop scan, README, readiness/traceability | Complete |

## Acceptance criteria

Final status is recorded with actual outputs in `docs/evidence/verification.md`; the checklist below mirrors those results.

- [x] `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` all pass from the project directory (72/72 unit tests; build exit 0).
- [x] `npm run dev` serves the page (HTTP 200 on port 3001); production `npm start` serves the page (HTTP 200 on port 3000).
- [x] Planner loads live Fast/Standard fee rates, computes fee and receive with integer math, validates bad amounts, and shows fee error with Retry (verified live and with mocked failures/malformed payloads in Chromium).
- [x] Tracker returns complete and pending from live Iris, distinguishes invalid / not-found / upstream error, and preserves input (live sample complete, live message-hash pending, live zero-hash 404, mocked 502/504/network/mismatch).
- [x] Arc panel shows RPC-derived chain ID 5042002 and latest block; Refresh works and failure leaves a clearly labelled stale reading or initial error (live and mocked 502/504 in Chromium).
- [x] All displayed numbers/claims are live, sourced, or labelled reference/sample; no invented metrics or logos (source audit in `docs/research.md`, copy checked against it).
- [x] Primary journeys work at 1440×900, 390×844, 320px, 200% zoom equivalent, 200% text, keyboard-only with visible focus, and no page-level horizontal overflow (scripted Chromium, 48/48 responsive + keyboard/contrast checks; see `docs/evidence/verification.md`).
- [x] Slop scan run and findings reviewed/fixed; Lighthouse lab metrics recorded with conditions (slop scan exit 0, no signals; Lighthouse mobile/desktop reports in `docs/evidence/`).
- [x] README, verification, readiness, traceability, and evidence screenshots reflect the final build.
