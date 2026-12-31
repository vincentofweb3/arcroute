# ArcRoute

**A read-only CCTP testnet preflight desk for moving USDC onto Arc.**

ArcRoute plans a CCTP V2 route from four Sepolia testnets to Arc Testnet, prices the transfer from live Circle Iris sandbox fee rates, tracks a burn from source transaction hash to Arc mint, and reads Arc Testnet's chain ID and latest block from the official RPC. No wallet, no keys, no transactions, no accounts.

**Live demo:** https://arcroute-three.vercel.app · **Source:** https://github.com/vincentofweb3/arcroute

Run locally with `npm run build && npm start` → [localhost:3000](http://localhost:3000). No wallet, no keys, no transactions, no accounts.

![ArcRoute desktop hero with route planner](docs/evidence/01-desktop-1440.png)

## What it does

| Surface | What you get | Live source | Fallback / honesty rule |
| --- | --- | --- | --- |
| **Route planner** | Pick Base, Ethereum, Arbitrum, or OP Sepolia, enter a USDC amount, choose Fast or Standard, read fee, estimated receive, and Circle's attestation timing reference on a Burn → Attest → Mint rail | Iris sandbox `GET /v2/burn/USDC/fees/{sourceDomain}/26` via `/api/cctp/fees` | Fast estimate stays blank with a visible error + Retry if the fee API fails. Standard demonstrates Circle's documented 0 bps (free) rate and says so. Values are always labelled "Reference estimate" / "Not a live quote". |
| **Tracker** | Look up a source transaction hash (Iris V2 across the four supported domains) or a Circle message hash (V1 attestation status) | Iris sandbox `/v2/messages/{domain}?transactionHash=…` and `/v1/attestations/{messageHash}` via `/api/cctp/attestation` | Distinct idle, loading, invalid, pending, complete, not-found, and API-error states. Input is preserved on errors. One real testnet transfer is available as a clearly labelled sample that still performs a live lookup. |
| **Arc network panel** | Live Arc Testnet chain ID and latest block, manual Refresh, UTC reading time, endpoint and explorer link | Official Arc Testnet RPC `https://rpc.testnet.arc.io`: `eth_chainId` then `eth_blockNumber`, server-side via `/api/arc/network` | Initial failure shows "Unavailable" + Retry (no fabricated number). A failed refresh keeps the last good reading, labels it "Stale", shows both timestamps, and offers "Retry refresh". No automatic polling. |
| **Route mechanics & Arc notes** | Burn/Attest/Mint explainer, Fast vs Standard comparison table, fee mechanics, Arc USDC gas and 18- vs 6-decimal native USDC | Explained from Circle and Arc documentation, every claim linked | Static content; a numbered source list with access dates appears on the page and in [docs/research.md](docs/research.md). |

Out of scope by design: wallet connection, signing, private keys, real transfers, mainnet funds, CCTP Forwarding Service, upfront fee quotes, accounts, persistence, analytics.

## Quick start

Requirements: Node.js **≥ 22.12** (built and verified on 22.23.4) and npm (10.9.9 used). No environment variables, API keys, or wallets are needed — `.env.example` documents this.

```bash
npm install
npm run dev        # http://localhost:3000
```

Production-style run:

```bash
npm run build
npm start          # http://localhost:3000
```

Checks:

```bash
npm run lint       # ESLint 9 flat config
npm run typecheck  # tsc --noEmit
npm test           # Vitest, 72 unit tests
```

The app fetches only public, keyless endpoints from its own server routes. The browser never calls Circle or Arc directly.

## Verified live values (2026-12-31)

These were observed during the build and verification runs; they can change because they are live data.

| Check | Observed |
| --- | --- |
| Arc Testnet chain ID | `5042002` (`0x4cef52`) from `eth_chainId`; block advancing around 80.16M during the session |
| Iris sandbox fee, Base/OP/Arbitrum Sepolia → Arc | Fast (`finalityThreshold: 1000`): `0.325` bps; Standard (`2000`): `0` bps |
| Iris sandbox fee, Ethereum Sepolia → Arc | Fast: `0.25` bps; Standard: `0` bps |
| Sample transfer (Base Sepolia → Arc Testnet) | `0.03` USDC burned; attestation `complete`; `feeExecuted = 1` micro-USDC (`0.000001` USDC); CCTP `v2`; Arc mint tx `0x32564a208228083e9b36098c726c84a55eee48301b41c88e65cd6476e8b471e9` |
| Pending message-hash probe | `0x912f22a13e9ccb979b621500f6952b2afd6e75be7eadaed93fc2625fe11c52a2` → `{"attestation":"PENDING","status":"pending_confirmations"}` |

Sample source transaction: [`0x09ee1383a51180ab18d9dbddf65116daa38688c42d072b67dbc6e98c9c1711e9`](https://base-sepolia.blockscout.com/tx/0x09ee1383a51180ab18d9dbddf65116daa38688c42d072b67dbc6e98c9c1711e9) on Base Sepolia. No lookup result is pre-baked: pressing **Load sample tx** fills the hash and runs a live Iris request; the result carries a "Sample transaction" tag.

## Accuracy notes

- **Chain registry.** Four CCTP source testnets are verified against Circle's supported-blockchains table and USDC contract list: Ethereum Sepolia (domain 0, chain 11155111), OP Sepolia (2, 11155420), Arbitrum Sepolia (3, 421614), Base Sepolia (6, 84532). Destination is fixed to Arc Testnet (domain 26, chain 5042002).
- **Timing is a reference.** Fast and Standard attestation windows use Circle's published averages for the Ethereum / OP / Arbitrum / Base *mainnet family* (~20 s Ethereum, ~8 s L2s, ~15–19 min Standard). Circle does not publish separate Sepolia timings; the UI states these are source-family reference values, not a testnet guarantee.
- **Fee math.** Fees use integer `BigInt` micro-USDC arithmetic with the live rate kept exact, rounded up and capped at the amount:

  ```text
  microBps = round(minimumFeeBps × 1_000_000)
  feeMicro = min(amountMicro, ceil(amountMicro × microBps ÷ (10_000 × 1_000_000)))
  receive  = amountMicro − feeMicro
  ```

  For example, 100 USDC at 0.325 bps → fee 0.00325 USDC, receive 99.99675 USDC. 0.03 USDC at 0.325 bps → fee 0.000001 USDC (ceiling), receive 0.029999 USDC, matching the real sample's `feeExecuted = 1`. See [docs/research.md](docs/research.md#fee-formula-used) for why this differs from the fee how-to's `round(bps × 100)` example.
- **"Complete" means Circle's attestation is complete.** It is not by itself proof of mint; the tracker shows the Arc mint transaction separately when Iris reports one. Message-hash lookups use Circle's documented V1 endpoint, are labelled "Attestation status only", and explain that limitation in the UI.
- **Arc facts.** Arc's native gas token is USDC (18 decimals on the native interface, 6 via the ERC-20 interface; one balance). Gas docs cite a minimum base fee of 20 Gwei and a design target of about $0.001 per ERC-20 transfer under normal load — worded as a design target, not a live quote.

## Architecture

```text
Browser (client components, no secrets)
  ├─ GET /api/cctp/fees?source=base-sepolia ───────► server ──► Iris sandbox /v2/burn/USDC/fees/6/26
  ├─ GET /api/cctp/attestation?type=tx&hash=0x… ───► server ──► Iris sandbox /v2/messages/{6,0,3,2}?transactionHash=…
  ├─ GET /api/cctp/attestation?type=message&hash=… ► server ──► Iris sandbox /v1/attestations/{hash}
  └─ GET /api/arc/network ──────────────────────────► server ──► Arc Testnet RPC eth_chainId → eth_blockNumber
```

- **Stack:** Next.js 16.5.3 App Router, React 19.3.1, TypeScript 5.9.3, plain CSS with custom properties, two self-hosted Fontsource variable families (Instrument Sans, JetBrains Mono), one custom inline icon set. Runtime dependencies are only Next, React, React DOM, and the two font packages.
- **Server routes** live in `src/app/api/**/route.ts`; all are `force-dynamic`, send `Cache-Control: no-store`, validate input against a fixed allowlist before any outbound request, and use an 8 s upstream timeout.
- **Stable API envelope:** success returns JSON directly; errors return `{ "error": { "code", "message" } }` with `400` invalid input, `404` not found, `502` upstream error or RPC chain mismatch, `504` upstream timeout, `500` internal error. Browser requests normalize errors into a small `ApiResult` type.
- **Arc RPC resilience:** `eth_chainId` and `eth_blockNumber` are called sequentially on one server request (concurrent calls were intermittently dropped). Because the public Cloudflare-fronted RPC also drops fresh connections (~0.5 s `ETIMEDOUT`), transient network/HTTP/per-attempt-timeout failures retry up to 6 times with a 2.5 s per-attempt cap and 100 ms × attempt backoff, inside one 8 s budget. Malformed payloads and chain-ID mismatches are never retried.
- **Tracker tx lookup:** validates `0x` + 64 hex chars, normalizes to lowercase, and queries Iris V2 for domains 6, 0, 3, and 2 in parallel. A 404 on all four is "not found"; a transport failure with no hit is an upstream error, never a false not-found. Input edits or mode switches abort in-flight requests and reset to idle.
- **No persistence:** all state is ephemeral React state; no cookies, localStorage, analytics, or logging.

```text
src/
  app/
    api/arc/network/route.ts
    api/cctp/attestation/route.ts
    api/cctp/fees/route.ts
    globals.css            design system, responsive + reduced-motion rules
    layout.tsx             metadata, skip link, local fonts
    page.tsx               server-rendered landing page
  components/
    Planner.tsx            route planner (client)
    Tracker.tsx            attestation tracker (client)
    ArcNetworkPanel.tsx    live Arc panel (client)
    SiteHeader.tsx, ExternalLink.tsx, Icons.tsx
  lib/
    chains.ts              verified chain registry, sample, source links
    planner.ts             amount parsing, formatting, BigInt fee estimate
    validation.ts          hash validation/normalization
    iris.ts, arc.ts        server-side upstream clients
    upstream.ts            bounded fetch + error normalization
    api-response.ts        JSON envelopes
    client.ts, content.ts, format.ts, types.ts
tests/                     72 Vitest unit tests (planner math, validation, chains, Iris, Arc + error mapping)
docs/                      research, decisions, spec, readiness, traceability, verification, evidence
```

## Screenshots

All screenshots are from the final production build (`npm start`) captured in Chromium 1255 via Playwright at the stated viewports. More are in [docs/evidence/](docs/evidence/) and indexed in [docs/evidence/verification.md](docs/evidence/verification.md).

| Preview | What it shows |
| --- | --- |
| ![Tracker sample complete result](docs/evidence/07-tracker-sample-complete.png) | Tracker after **Load sample tx**: live Iris response, Complete + "Sample transaction" stamps, decoded amount/fee, Arc mint tx, source/Iris links |
| ![Arc panel live](docs/evidence/09-arc-panel.png) | Arc Testnet panel: chain ID 5042002 (0x4cef52), live block, UTC reading, manual Refresh |
| ![Planner Standard fallback during fee outage](docs/evidence/42-planner-standard-fallback.png) | Fee-API failure state with Standard selected: documented 0 bps fallback with an explicit notice and Retry |
| ![Arc stale state](docs/evidence/49-arc-stale.png) | Failed refresh keeps the last good reading, labelled Stale with snapshot and failure timestamps |
| ![Mobile hero at 390px](docs/evidence/23-mobile-390-hero.png) | Primary journey at 390×844 |
| ![Arc notes section](docs/evidence/12-arc-notes.png) | Arc field notes with source links |

## Verification summary

Full commands, evidence table, and gaps: [docs/evidence/verification.md](docs/evidence/verification.md). Final runs on 2026-12-31 against the final build:

| Gate | Command / method | Result |
| --- | --- | --- |
| Install | `npm install --no-audit --no-fund --prefer-offline` | Pass (379 packages; lockfile committed) |
| Lint | `npm run lint` | Pass (0 problems) |
| Typecheck | `npm run typecheck` | Pass |
| Unit tests | `npm test` | Pass — **72/72** in 5 files |
| Production build | `npm run build` | Pass — `/` static, 3 API routes dynamic |
| Production server | `npm start` + Chromium/curl | Pass — HTTP 200; live APIs |
| Dev server | `npm run dev -- -p 3001` | Pass — HTTP 200, page + fees API; no generated `AGENTS.md` |
| Deployment | `vercel deploy --prod` → https://arcroute-three.vercel.app (GitHub: https://github.com/vincentofweb3/arcroute) | Pass — anonymous HTTP 200; live fees, Arc RPC and sample tracker APIs return 200; scripted Chromium check at 1440×900 and 390×844: 0 console errors, no overflow |
| Core journey (Chromium 1440×900) | Scripted Playwright, 95 assertions | Pass — **95/95**, zero console errors on happy paths; the deliberate zero-hash not-found lookup produced only its expected 404 log |
| States & failure paths (mocked 502/504/malformed/network) | Playwright route interception, 23 assertions | Pass — **23/23** |
| Keyboard, a11y, contrast, responsive, zoom, reduced motion | Playwright, 48 assertions | Pass — **48/48** (1440×900, 390×844, 320×844, 720×450 200% zoom equivalent, 200% root text, reduced motion) |
| Slop scan | `node ~/.config/opencode/skills/product-craft/scripts/slop-scan.mjs … --strict` | Pass — "No heuristic slop signals found in 32 file(s).", exit 0 |
| Lighthouse lab (mobile) | Lighthouse 11.7.1, default mobile emulation + slow 4G/4× CPU throttling | Perf **83**, A11y **100**, Best Practices **100**, SEO **100**; LCP 2.8 s, CLS 0, TBT 480 ms |
| Lighthouse lab (desktop) | Lighthouse 11.7.1, `--preset=desktop` | Perf **99**, A11y **100**, Best Practices **100**, SEO **100**; LCP 0.7 s, CLS 0.04, TBT 80 ms |
| CrUX field data | — | **Not available** (local build, no public origin) — not claimed |

Reports: [docs/evidence/lighthouse-mobile.json](docs/evidence/lighthouse-mobile.json), [docs/evidence/lighthouse-desktop.json](docs/evidence/lighthouse-desktop.json). Lighthouse was installed temporarily outside the repository (`/tmp/opencode/lighthouse-run`, v11.7.1 — v12/v13 installs failed on unavailable transitive versions in the registry mirror). Lab numbers are synthetic single-URL observations, not field data.

### Accessibility highlights

- Skip link is the first tab stop, becomes visible on focus, and moves focus to `<main>`; all 21 tested tab stops show a solid ≥2 px accent focus ring (3 px on controls), including custom radio cards and the dark Arc panel.
- One `h1`, no skipped heading levels, no duplicate IDs, labelled inputs/selects, accessible names on every link/button, `role="alert"` for errors, live status text for async results, `aria-busy` during requests, labelled focusable scroll region for the comparison table.
- All sampled text/background pairs and the input placeholder meet WCAG AA (4.2–16.4:1); brand link and primary controls are ≥ 44×44 CSS px; the header wraps cleanly at 200% root text at 390 px.
- No horizontal page overflow at 1440, 390, 320, 200% zoom equivalent (720×450 CSS px), or 200% root text; comparison table scrolls inside its own keyboard-focusable region at 320 px.
- `prefers-reduced-motion: reduce` disables transitions and smooth scrolling; there are no looping animations.

Not verified: screen-reader announcements with NVDA/VoiceOver/JAWS, Firefox/Safari rendering, real touch-device testing, text-spacing override (WCAG 1.4.12), RTL/CJK localization, deployed-origin performance or CrUX field metrics.

## Sources

All sources were accessed **2026-12-31**. The complete verification notes, chain registry, fee formuula derivation, live probes, and access date are in [docs/research.md](docs/research.md).

| # | Source | URL |
| --- | --- | --- |
| R1 | Circle — Supported blockchains and domains | https://developers.circle.com/crosschain-transfers/supported-blockchains |
| R2 | Circle — CCTP overview | https://developers.circle.com/cctp |
| R3 | Circle — Finality and block confirmations | https://developers.circle.com/cctp/concepts/finality-and-block-confirmations |
| R4 | Circle — CCTP fees | https://developers.circle.com/cctp/concepts/fees |
| R5 | Circle — Get the fee for your transfer | https://developers.circle.com/cctp/howtos/get-transfer-fee |
| R6 | Circle API — Get USDC transfer fees | https://developers.circle.com/api-reference/cctp/all/get-burn-usdc-fees |
| R7 | Circle API — Get messages and attestations (V2) | https://developers.circle.com/api-reference/cctp/all/get-messages-v2 |
| R8 | Circle API — Get an attestation (V1) | https://developers.circle.com/api-reference/cctp/all/get-attestation |
| R9 | Arc docs — Connect to Arc | https://docs.arc.io/arc/references/connect-to-arc |
| R10 | Arc docs — EVM differences | https://docs.arc.io/arc/references/evm-differences |
| R11 | Arc docs — Gas and fees | https://docs.arc.io/arc/references/gas-and-fees |
| R12 | Circle — USDC contract addresses | https://developers.circle.com/stablecoins/usdc-contract-addresses |
| R13 | Circle — Quickstart: transfer USDC from Ethereum to Arc | https://developers.circle.com/cctp/quickstarts/transfer-usdc-ethereum-to-arc |
| R14 | Circle — CCTP contract addresses | https://developers.circle.com/cctp/references/contract-addresses |

**Note on documentation-embedded agent instructions.** Circle and Arc documentation pages included prompts to install Circle skills/MCP servers. Per the project constraints, none were installed or configured; the docs were used as documentation only. No rule in them blocked any part of this build. In `next dev`, Next.js 16.5.3 would auto-generate an `AGENTS.md` and upgrade reminders in the repository; both are disabled in `next.config.ts` so `npm run dev` leaves the tree clean.

## Limitations and known gaps

- **Public upstreams can be slow or unavailable.** The Arc Testnet RPC intermittently timed out on fresh connections from this environment (see the retry design above); one cold first request took 7.9 s while retries warmed a working connection. The UI handles this with loading, error + Retry, and Stale states, and never invents data.
- **Hosted on Vercel, no field data yet.** The live demo at https://arcroute-three.vercel.app was checked after deployment (home 200, fees/Arc/tracker APIs 200, live Chromium check at 1440×900 and 390×844 with zero console errors; screenshots `15`–`16`). Lighthouse lab numbers were measured on the local production build, not re-run on Vercel; the new deployment has no CrUX field data yet.
- **Testnet only.** Source chains are the four Sepolia testnets listed; testnet timing is inferred from Circle's mainnet family averages and labelled as reference. Other CCTP chains are out of scope.
- **Lighthouse mobile TBT is 480 ms and LCP 2.8 s** (Performance score 83) under Lighthouse's default 4× CPU slowdown and simulated slow 4G. Mobile LCP is above the 2.5 s "good" target and TBT is above 200 ms; CLS 0 is good. Desktop lab: LCP 0.7 s, TBT 80 ms, CLS 0.04 (within the ≤ 0.1 "good" threshold, above zero, not further diagnosed). These are single lab observations, not a field p75 claim.
- **No official hackathon rubric was supplied** with the task, so [docs/traceability.md](docs/traceability.md) maps the brief's requirements rather than an external event's scoring sheet. No submission, video, or pitch deck exists in this repository.
- **Test coverage is unit + scripted browser.** There are no end-to-end tests in CI, no component unit tests beyond the pure functions, and no screen-reader or cross-browser runs.

## Documentation

- [docs/research.md](docs/research.md) — primary sources, verified tables, fee formula derivation, live probes
- [docs/decisions.md](docs/decisions.md) — decision log and assumptions
- [docs/spec.md](docs/spec.md) — product brief, frozen five-line design direction, state matrix, architecture, milestones, acceptance checklist
- [docs/evidence/verification.md](docs/evidence/verification.md) — gate-by-gate verification report and evidence index
- [docs/readiness.md](docs/readiness.md) — testing/demo/submission readiness review with known gaps
- [docs/traceability.md](docs/traceability.md) — requirement traceability, evidence index, demo moments, gap register
- [docs/evidence/](docs/evidence/) — screenshots and Lighthouse JSON reports
