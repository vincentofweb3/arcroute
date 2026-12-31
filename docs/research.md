# Research Log

All sources accessed **2026-12-31** unless noted. "Live check" means an actual HTTP request from this environment on that date; values can change over time.

## Primary sources

| # | Source | URL | What was verified |
| --- | --- | --- | --- |
| R1 | Circle — Supported blockchains and domains | https://developers.circle.com/crosschain-transfers/supported-blockchains | Domain IDs are the same on mainnet and testnet; arbitrary mapping not chain ID. Ethereum 0, OP Mainnet 2, Arbitrum 3, Base 6, Arc 26. Standard supported for all; Fast supported for Ethereum/OP/Arbitrum/Base and marked **N/A** for Arc (standard already fast); "if a mainnet is listed, its official testnet is also supported." |
| R2 | Circle — CCTP overview | https://developers.circle.com/cctp | CCTP V2 burn-and-mint; Fast Transfer targets ~8–20 seconds, Standard ~15–19 minutes on Ethereum/L2s; fees are deducted from the transferred amount; V1 is legacy. |
| R3 | Circle — Finality and block confirmations | https://developers.circle.com/cctp/concepts/finality-and-block-confirmations | Fast attestation averages: Ethereum ~20 s (2 blocks), Arbitrum/Base/OP Mainnet ~8 s (1 block). Standard: Ethereum, Arbitrum, Base, OP Mainnet ~15–19 min; Arc ~0.5 s (1 block). Tables use mainnet names; testnet timing is not separately published. |
| R4 | Circle — CCTP fees | https://developers.circle.com/cctp/concepts/fees | Fast Transfer fees vary by route, are deducted at mint, and Standard Transfer is free for USDC. Do not hardcode fee values; query the fee API. `maxFee` too low can revert a burn; Circle suggests a 10–20% buffer. Optional upfront fees are out of scope. |
| R5 | Circle — Get the fee for your transfer | https://developers.circle.com/cctp/howtos/get-transfer-fee | Example uses Iris sandbox `GET /v2/burn/USDC/fees/0/26`; fees are in basis points (1 bps = 0.01%); sample fee calculation `(amount * round(minimumFee * 100)) / 1_000_000` over 6-decimal subunits. |
| R6 | Circle API — Get USDC transfer fees | https://developers.circle.com/api-reference/cctp/all/get-burn-usdc-fees | Endpoint `/v2/burn/USDC/fees/{sourceDomainId}/{destDomainId}`; response array of `{finalityThreshold, minimumFee}`; threshold 1000 Fast, 2000 Standard; `minimumFee` in bps; 400/404 documented. |
| R7 | Circle API — Get messages and attestations (V2) | https://developers.circle.com/api-reference/cctp/all/get-messages-v2 | `GET /v2/messages/{sourceDomainId}` with `transactionHash` or `nonce` required. 200 returns `messages[]` and `sourceTxHash`; message fields include `status` (`complete` / `pending_confirmations`), `attestation`, `decodedMessage`, `delayReason`, `forwardState`, `destinationMintTxHash`, `cctpVersion`. 404 example "Message not found for provided parameters." |
| R8 | Circle API — Get an attestation (V1 legacy path) | https://developers.circle.com/api-reference/cctp/all/get-attestation | `GET /v1/attestations/{messageHash}` documented as CCTP V1 (legacy) path; returns `{status, attestation}` where status is `complete` or `pending_confirmations`; 404 "Message hash not found". Used only because V2 messages needs a tx hash or nonce plus a source domain and cannot accept a bare message hash. |
| R9 | Arc docs — Connect to Arc | https://docs.arc.io/arc/references/connect-to-arc | Arc Mainnet chain ID 5042, RPC `https://rpc.mainnet.arc.io`, explorer `https://explorer.arc.io`; Arc Testnet chain ID 5042002, RPC `https://rpc.testnet.arc.io`; native currency USDC. Testnet explorer `https://explorer.testnet.arc.io`. |
| R10 | Arc docs — EVM differences | https://docs.arc.io/arc/references/evm-differences | USDC is Arc's native token; native interface uses 18 decimals, ERC-20 interface uses 6 decimals, one shared balance; divide native units by 10¹² to display USDC. Minimum base fee 20 Gwei; deterministic finality on inclusion (sub-second blocks). |
| R11 | Arc docs — Gas and fees | https://docs.arc.io/arc/references/gas-and-fees | Fees are denominated in USDC; gas unit USDC (18 decimals); EIP-1559 + EWMA; minimum base fee 20 Gwei, maximum 20,000 Gwei; design-time target ~$0.001 per ERC-20 transfer under normal load; `maxFeePerGas` must be ≥20 Gwei. |
| R12 | Circle — USDC contract addresses | https://developers.circle.com/stablecoins/usdc-contract-addresses | Ethereum Sepolia `0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238`; OP Sepolia `0x5fd84259d66Cd46123540766Be93DFE6D43130D7`; Arbitrum Sepolia `0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d`; Base Sepolia `0x036CbD53842c5426634e7929541eC2318f3dCF7e`; Arc Testnet `0x3600000000000000000000000000000000000000`. |
| R13 | Circle CCTP quickstart — Transfer USDC from Ethereum to Arc | https://developers.circle.com/cctp/quickstarts/transfer-usdc-ethereum-to-arc | Confirms Arc Testnet is a CCTP V2 destination and that testnet flows use the sandbox Iris API. |
| R14 | Circle — Contract addresses (CCTP) | https://developers.circle.com/cctp/references/contract-addresses | Cross-checked testnet CCTP deployment context; no contract calls are made by ArcRoute. |

### Notes on documentation-embedded agent instructions

Circle and Arc documentation pages include a block titled "Agent Instructions" recommending installation of Circle skills and an MCP server. Per the task constraints, none were installed or configured. The docs were read as documentation only. No installation rule blocked any part of the build.

## Chain registry used by ArcRoute

| Source (testnet) | Chain ID | CCTP domain | USDC (6 decimals) | Explorer | Fast family average | Standard family average |
| --- | --- | --- | --- | --- | --- | --- |
| Ethereum Sepolia | 11155111 | 0 | `0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238` | https://sepolia.etherscan.io | ~20 s | ~15–19 min |
| OP Sepolia | 11155420 | 2 | `0x5fd84259d66Cd46123540766Be93DFE6D43130D7` | https://sepolia-optimism.etherscan.io | ~8 s | ~15–19 min |
| Arbitrum Sepolia | 421614 | 3 | `0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d` | https://sepolia.arbiscan.io | ~8 s | ~15–19 min |
| Base Sepolia | 84532 | 6 | `0x036CbD53842c5426634e7929541eC2318f3dCF7e` | https://base-sepolia.blockscout.com | ~8 s | ~15–19 min |
| **Destination:** Arc Testnet | 5042002 | 26 | `0x3600000000000000000000000000000000000000` (ERC-20 view) | https://explorer.testnet.arc.io | N/A (standard already fast) | Arc-as-source ~0.5 s, not used for destination timing |

Chain IDs for testnets are the standard public EVM testnet IDs (Ethereum Sepolia 11155111, OP Sepolia 11155420, Arbitrum Sepolia 421614, Base Sepolia 84532) and are listed as reference metadata only; ArcRoute never sends transactions to them. The domain IDs, USDC addresses, and Arc chain IDs are sourced from R1, R9, and R12.

**Timing caveat:** Circle's attestation tables (R3) list Ethereum, Arbitrum, Base, and OP Mainnet, not their Sepolia testnets. ArcRoute presents those published family averages as reference framing and says so in the UI; actual testnet attestation time varies and is not guaranteed.

## Fee formula used

Circle's fee API returns `minimumFee` in basis points for `finalityThreshold` 1000 (Fast) and 2000 (Standard). Circle's how-to (R5) computes the protocol fee in 6-decimal subunits as:

```
feeSubunits = (amountSubunits × round(minimumFeeBps × 100)) ÷ 1_000_000
```

ArcRoute does **not** reproduce the 0.01 bps rounding step, because live Fast rates on these routes are 0.25–0.325 bps and rounding 0.325 bps would distort small transfers. Instead it keeps the live rate exact in integer micro-bps and rounds the resulting fee **up** to the next micro-USDC, capped at the entered amount:

```
microBps  = round(minimumFeeBps × 1_000_000)          // integer, e.g. 0.325 bps → 325_000
feeMicro  = min(amountMicro, ceil(amountMicro × microBps ÷ (10_000 × 1_000_000)))
```

All arithmetic is `BigInt`. Two checks against the live sandbox on 2026-12-31:

- 100 USDC at 0.325 bps → `100_000_000 × 325_000 ÷ 10_000_000_000 = 3_250` micro-USDC = **0.00325 USDC**.
- 0.03 USDC at 0.325 bps → `30_000 × 0.325 ÷ 10_000 = 0.975` micro-USDC → `ceil` = **1 micro-USDC (0.000001 USDC)**. The real sample transaction's Iris response reports `feeExecuted = 1`, matching the ceiling; the how-to's `round(0.325 × 100)` step would have produced 0.

Standard mode uses the API's `finalityThreshold: 2000` rate when available; Circle documents Standard as free for USDC, so if fee data is unavailable Standard still uses 0 bps with a source-labelled note. Fast mode requires live fee data and shows an error with Retry if Iris is unavailable — no fee rates are hardcoded.

## Live environment checks (2026-12-31)

| Check | Request | Observed |
| --- | --- | --- |
| Arc Testnet chain ID | `POST https://rpc.testnet.arc.io` `eth_chainId` | `{"jsonrpc":"2.0","id":1,"result":"0x4cef52"}` → 5042002 (0x4CEF52) |
| Arc Testnet block | `POST https://rpc.testnet.arc.io` `eth_blockNumber` | Hex result returned and decoded; later UI reads are live |
| Arc Mainnet sanity check | `POST https://rpc.mainnet.arc.io` `eth_chainId` / `eth_blockNumber` | `0x13b2` → 5042; block hex returned |
| Sandbox fee — Ethereum Sepolia → Arc | `GET https://iris-api-sandbox.circle.com/v2/burn/USDC/fees/0/26` | `[{"finalityThreshold":1000,"minimumFee":0.25},{"finalityThreshold":2000,"minimumFee":0}]` |
| Sandbox fee — OP Sepolia → Arc | `GET .../fees/2/26` | `[{"finalityThreshold":1000,"minimumFee":0.325},{"finalityThreshold":2000,"minimumFee":0}]` |
| Sandbox fee — Arbitrum Sepolia → Arc | `GET .../fees/3/26` | `[{"finalityThreshold":1000,"minimumFee":0.325},{"finalityThreshold":2000,"minimumFee":0}]` |
| Sandbox fee — Base Sepolia → Arc | `GET .../fees/6/26` | `[{"finalityThreshold":1000,"minimumFee":0.325},{"finalityThreshold":2000,"minimumFee":0}]` |
| Sample tx lookup | `GET https://iris-api-sandbox.circle.com/v2/messages/6?transactionHash=0x09ee1383a51180ab18d9dbddf65116daa38688c42d072b67dbc6e98c9c1711e9` | 1 message, status `complete`, source domain 6, destination domain 26, amount `30000` (0.03 USDC), feeExecuted `1` (0.000001 USDC), destinationMintTxHash `0x32564a208228083e9b36098c726c84a55eee48301b41c88e65cd6476e8b471e9` |
| Sample mint transaction | Arc explorer API v2 address history for `0xE737e5cEBEEBa77EFE34D4aa090756590b1CE275` | Mint tx `0x3256…71e9` calls `receiveMessage`; its message bytes contain the same nonce and Arc amount 30000 subunits; timestamp 2026-12-31T03:06:51Z |
| Not found — tx | `GET .../v2/messages/0?transactionHash=0x00…00` | HTTP 404 `{"error":"Message not found for provided parameters"}` |
| Not found — message hash | `GET .../v1/attestations/0x00…00` | HTTP 404 `{"error":"Message hash not found"}` |
| Pending — message hash | `GET .../v1/attestations/0x912f22a13e9ccb979b621500f6952b2afd6e75be7eadaed93fc2625fe11c52a2` | HTTP 200 `{"attestation":"PENDING","status":"pending_confirmations"}` on sandbox (note: live payload uses string `"PENDING"`, not `null` as the schema example shows) |
| Sample explorer pages | Base Sepolia Blockscout tx page and Arc Testnet explorer tx page | Both returned HTTP 200 |
| Arc Testnet RPC connection behavior | Repeated `POST https://rpc.testnet.arc.io` from Node 22 (`eth_chainId` / `eth_blockNumber`) | The endpoint is Cloudflare-fronted (`104.18.20.97`, `104.18.21.97`). Fresh connections intermittently failed fast with `ETIMEDOUT` (~0.5 s, roughly half of fresh direct probes during the check), while warm keep-alive calls succeeded in ~0.2–0.9 s. Two concurrent calls from one client were also occasionally dropped. Mitigation in `src/lib/arc.ts`: sequential `eth_chainId` then `eth_blockNumber`, up to 6 attempts for network/HTTP/per-attempt-timeout failures, 2.5 s per-attempt cap, 100 ms × attempt backoff, all inside one 8 s budget; chain-ID mismatch and malformed payloads are never retried. After this change, 12/12 sequential `GET /api/arc/network` probes returned 200 (first call 7.89 s while retrying cold connections, then 0.43–0.89 s). |

The sample transaction is a real public testnet transaction included as the single labelled sample value. It is not generated, and its result is never embedded as a fallback: the tracker always queries Iris live.

**Operational note (2026-12-31):** the public Arc Testnet RPC can be slow or briefly unavailable from a given network. ArcRoute surfaces this honestly: the initial panel shows "Unavailable" with Retry if all server-side attempts fail, a failed manual refresh keeps the last good reading labelled "Stale", and no fabricated block number is ever displayed.

## Library documentation checked (Context7)

- Next.js App Router (library `/vercel/next.js`): Route Handlers are uncached by default in Next 15+; dynamic route params are async; ESLint runs via `eslint .` with flat config `eslint-config-next/core-web-vitals` + `eslint-config-next/typescript`; error boundaries use `error.tsx` with `retry`. Checked before writing integration code.
- Existing library APIs already in use: React 19, Vitest 5, Fontsource variable packages (basic CSS imports; no framework integration).
