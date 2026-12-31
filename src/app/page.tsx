import { ArcNetworkPanel } from "@/components/ArcNetworkPanel";
import { ExternalLink } from "@/components/ExternalLink";
import { ArcMark, ArrowDownIcon } from "@/components/Icons";
import { Planner } from "@/components/Planner";
import { SiteHeader } from "@/components/SiteHeader";
import { Tracker } from "@/components/Tracker";
import {
  ARC_TESTNET,
  SAMPLE_TRANSFER,
  SOURCE_LINKS,
  explorerTxUrl,
  getSourceChain,
} from "@/lib/chains";
import { ACCESS_DATE, PRIMARY_SOURCES } from "@/lib/content";

const sampleSource = getSourceChain(SAMPLE_TRANSFER.sourceId);
const sampleSourceUrl = sampleSource
  ? explorerTxUrl(sampleSource.explorerBase, SAMPLE_TRANSFER.sourceTxHash)
  : null;
const sampleMintUrl = explorerTxUrl(
  ARC_TESTNET.explorerBase,
  SAMPLE_TRANSFER.mintTxHash,
);

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main id="main-content" tabIndex={-1}>
        {/* 01 — Planner */}
        <section className="hero" id="planner" aria-labelledby="hero-title">
          <div className="container hero-grid">
            <div className="hero-copy">
              <p className="kicker">
                <span>01</span> CCTP preflight · Arc Testnet
              </p>
              <h1 id="hero-title">
                Clear the route
                <br />
                before you burn<span className="full-stop">.</span>
              </h1>
              <p className="lede">
                ArcRoute prices a testnet USDC transfer from four CCTP source
                chains to Arc, shows the fee and attestation wait before
                anything is signed, and tracks real burns through Circle Iris.
              </p>
              <dl className="hero-manifest">
                <div>
                  <dt>Scope</dt>
                  <dd>Four CCTP testnets → Arc Testnet (domain 26)</dd>
                </div>
                <div>
                  <dt>Access</dt>
                  <dd>Read-only. No wallet, keys, or transactions.</dd>
                </div>
                <div>
                  <dt>Data</dt>
                  <dd>
                    Circle Iris sandbox and the official Arc Testnet RPC, read
                    server-side
                  </dd>
                </div>
                <div>
                  <dt>Numbers</dt>
                  <dd>
                    Live fee rates, reference estimates, and reference timings —
                    each labelled
                  </dd>
                </div>
              </dl>
              <a className="hero-jump" href="#tracker">
                Already burned? Track a transfer
                <ArrowDownIcon size={15} />
              </a>
            </div>

            <Planner />
          </div>
        </section>

        {/* 02 — Mechanics */}
        <section
          className="section section-route"
          id="route"
          aria-labelledby="route-title"
        >
          <div className="container">
            <div className="section-head">
              <p className="kicker">
                <span>02</span> Route mechanics
              </p>
              <h2 id="route-title">Burn, attest, mint — in that order.</h2>
              <p className="section-lede">
                CCTP V2 is not a lock-and-mint bridge. USDC is burned on the
                source chain, Circle signs an attestation once finality is
                reached, and that attestation is submitted on Arc to mint
                native USDC.
              </p>
            </div>

            <ol className="step-grid">
              <li className="step">
                <p className="step-num">01</p>
                <h3>Burn on the source chain</h3>
                <p>
                  CCTP burns USDC on the source testnet and emits a message
                  carrying the amount, mint recipient, destination domain (26
                  for Arc), fee cap, and chosen finality threshold.
                </p>
                <p className="step-source">
                  <ExternalLink href={SOURCE_LINKS.cctpOverview}>
                    CCTP overview
                  </ExternalLink>
                </p>
              </li>
              <li className="step">
                <p className="step-num">02</p>
                <h3>Circle attests after finality</h3>
                <p>
                  Circle waits for the finality threshold you chose. Fast aims
                  for quicker finality and charges a protocol fee; Standard
                  waits for full finality and is free for USDC. Until the
                  attestation is signed, Iris reports{" "}
                  <code>pending_confirmations</code>.
                </p>
                <p className="step-source">
                  <ExternalLink href={SOURCE_LINKS.finality}>
                    Finality and block confirmations
                  </ExternalLink>{" "}
                  ·{" "}
                  <ExternalLink href={SOURCE_LINKS.messagesApi}>
                    Iris messages API
                  </ExternalLink>
                </p>
              </li>
              <li className="step">
                <p className="step-num">03</p>
                <h3>Mint on Arc</h3>
                <p>
                  The message and attestation are submitted on Arc, which mints
                  native USDC to the recipient. The protocol fee is deducted
                  from the transferred amount at mint, not added on top.
                </p>
                <p className="step-source">
                  <ExternalLink href={SOURCE_LINKS.fees}>
                    CCTP fees
                  </ExternalLink>{" "}
                  ·{" "}
                  <ExternalLink href={SOURCE_LINKS.arcEvmDifferences}>
                    Arc EVM differences
                  </ExternalLink>
                </p>
              </li>
            </ol>

            <div className="mechanics-grid">
              <div className="table-block">
                <h3 className="block-title">Fast vs Standard</h3>
                <div
                  className="table-scroll"
                  role="region"
                  aria-label="Fast Transfer and Standard Transfer comparison"
                  tabIndex={0}
                >
                  <table className="compare-table">
                    <caption className="sr-only">
                      Fast Transfer and Standard Transfer compared for USDC
                      routes from the four source testnets to Arc Testnet
                    </caption>
                    <thead>
                      <tr>
                        <th scope="col">Aspect</th>
                        <th scope="col">Fast Transfer</th>
                        <th scope="col">Standard Transfer</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <th scope="row">Protocol fee</th>
                        <td>
                          Variable rate in basis points, read live from
                          Circle’s fee API
                        </td>
                        <td>Free for USDC (0 bps)</td>
                      </tr>
                      <tr>
                        <th scope="row">
                          Attestation wait (Circle’s published examples)
                        </th>
                        <td>
                          ~8 s on Arbitrum, Base, and OP families; ~20 s on
                          Ethereum — 1 to 2 blocks
                        </td>
                        <td>
                          ~15–19 min on Ethereum, Arbitrum, Base, and OP;
                          about 65 Ethereum blocks
                        </td>
                      </tr>
                      <tr>
                        <th scope="row">Iris fee tier</th>
                        <td>
                          <code>finalityThreshold</code> 1000
                        </td>
                        <td>
                          <code>finalityThreshold</code> 2000
                        </td>
                      </tr>
                      <tr>
                        <th scope="row">What to watch</th>
                        <td>
                          Set <code>maxFee</code> high enough: Circle notes the
                          burn can revert if it is too low
                        </td>
                        <td>
                          No protocol fee, but the message waits for full
                          finality
                        </td>
                      </tr>
                      <tr>
                        <th scope="row">Pick it when</th>
                        <td>
                          Speed matters and a small protocol fee is acceptable
                        </td>
                        <td>Zero protocol fee matters more than speed</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <p className="table-hint" aria-hidden="true">
                  Scroll the table sideways to compare all columns.
                </p>
                <p className="fine-print">
                  Timings are Circle’s published examples for the Ethereum,
                  Arbitrum, Base, and OP Mainnet families, not promised testnet
                  service levels; actual testnet attestation time can vary.{" "}
                  <ExternalLink href={SOURCE_LINKS.finality}>
                    Finality and block confirmations
                  </ExternalLink>
                </p>
              </div>

              <aside className="note-block" aria-labelledby="fee-math-title">
                <h3 className="block-title" id="fee-math-title">
                  How the Fast fee is applied
                </h3>
                <ol className="mechanism-list">
                  <li>
                    Circle publishes a minimum fee in basis points for the
                    route and finality tier. 1 bps = 0.01%, so 0.325 bps is
                    0.00325%.
                  </li>
                  <li>
                    ArcRoute reads{" "}
                    <code>
                      /v2/burn/USDC/fees/&#123;source&#125;/{ARC_TESTNET.domain}
                    </code>{" "}
                    for Fast (threshold 1000) and Standard (threshold 2000). If
                    the live API fails, Fast estimates stay blank and Standard
                    keeps Circle’s documented 0 bps rate.
                  </li>
                  <li>
                    The rate is applied exactly in integer micro-USDC, rounded
                    up to the next 0.000001 USDC and capped at the amount.
                    Circle’s how-to example first rounds the bps rate to 0.01
                    bps; ArcRoute keeps the live rate, such as 0.325 bps, exact.
                  </li>
                  <li>
                    This is a reference estimate: Circle sets the actual fee at
                    attestation, and source-chain gas is not included.
                  </li>
                </ol>
                <p className="formula">
                  <code>fee = ceil(amount × bps ÷ 10,000)</code>
                  <span>amount and fee in micro-USDC (1 USDC = 1,000,000)</span>
                </p>
                <p className="aside-links">
                  <ExternalLink href={SOURCE_LINKS.fees}>
                    CCTP fees
                  </ExternalLink>{" "}
                  ·{" "}
                  <ExternalLink href={SOURCE_LINKS.feeHowTo}>
                    Get the transfer fee
                  </ExternalLink>{" "}
                  ·{" "}
                  <ExternalLink href={SOURCE_LINKS.feeApi}>
                    Get USDC transfer fees API
                  </ExternalLink>
                </p>
              </aside>
            </div>
          </div>
        </section>

        {/* 03 — Tracker + live Arc panel */}
        <section
          className="section section-verify"
          id="tracker"
          aria-labelledby="verify-title"
        >
          <div className="container">
            <div className="section-head">
              <p className="kicker">
                <span>03</span> Track &amp; verify
              </p>
              <h2 id="verify-title">Track a burn. Check Arc while you wait.</h2>
              <p className="section-lede">
                Look up a real CCTP message on Circle’s Iris sandbox, or read
                the latest Arc Testnet block straight from the official RPC.
                Both are read-only and fetched server-side on request.
              </p>
            </div>
            <div className="verify-grid">
              <Tracker />
              <ArcNetworkPanel />
            </div>
          </div>
        </section>

        {/* 04 — Arc field notes */}
        <section
          className="section section-notes"
          id="arc-notes"
          aria-labelledby="arc-title"
        >
          <div className="container">
            <div className="section-head">
              <p className="kicker">
                <span>04</span> Arc field notes
              </p>
              <h2 id="arc-title">USDC is Arc’s gas token. Plan around that.</h2>
              <p className="section-lede">
                Arc is an EVM-compatible chain where the native asset is USDC.
                Four details change how you read balances, fees, and settlement.
              </p>
            </div>
            <div className="notes-grid">
              <article className="note">
                <p className="note-num">01</p>
                <h3>Native USDC, two decimal views</h3>
                <p>
                  Arc’s native token is USDC. The native balance uses 18
                  decimals; the ERC-20 interface exposes the same balance with
                  6. Divide native units by 10¹² to get ERC-20 units, and do not
                  account for gas at 6 decimals.
                </p>
                <p className="equation">
                  <code>
                    1.000000 USDC (ERC-20) = 1.000000000000000000 USDC (native)
                  </code>
                </p>
                <p className="note-source">
                  <ExternalLink href={SOURCE_LINKS.arcEvmDifferences}>
                    Arc — EVM differences
                  </ExternalLink>
                </p>
              </article>
              <article className="note">
                <p className="note-num">02</p>
                <h3>Gas is denominated in USDC</h3>
                <p>
                  Arc uses EIP-1559 with an EWMA base fee, priced in USDC with
                  18 decimals. The minimum base fee is 20 Gwei and the maximum
                  is 20,000 Gwei, with a block gas limit of 30 million.
                </p>
                <p className="note-source">
                  <ExternalLink href={SOURCE_LINKS.arcGas}>
                    Arc — Gas and fees
                  </ExternalLink>
                </p>
              </article>
              <article className="note">
                <p className="note-num">03</p>
                <h3>Sub-second, deterministic finality</h3>
                <p>
                  Arc documents a 0.5-second block time and deterministic
                  finality when a block is included. There is no probabilistic
                  confirmation count to wait out.
                </p>
                <p className="note-source">
                  <ExternalLink href={SOURCE_LINKS.arcEvmDifferences}>
                    Arc — EVM differences
                  </ExternalLink>{" "}
                  ·{" "}
                  <ExternalLink href={SOURCE_LINKS.arcGas}>
                    Gas and fees
                  </ExternalLink>
                </p>
              </article>
              <article className="note">
                <p className="note-num">04</p>
                <h3>A design target is not a quote</h3>
                <p>
                  Arc’s docs describe a design target of about $0.001 per
                  ERC-20 transfer under normal load. That is a target, not a
                  live gas price. ArcRoute’s planner covers Circle’s protocol
                  fee only and excludes gas on both chains.
                </p>
                <p className="note-source">
                  <ExternalLink href={SOURCE_LINKS.arcGas}>
                    Arc — Gas and fees
                  </ExternalLink>
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* 05 — Method and sources */}
        <section
          className="section section-sources"
          id="sources"
          aria-labelledby="sources-title"
        >
          <div className="container">
            <div className="section-head">
              <p className="kicker">
                <span>05</span> Method &amp; sources
              </p>
              <h2 id="sources-title">
                What is live, what is reference, what is out of scope.
              </h2>
            </div>

            <div className="boundary-grid">
              <div className="boundary-col">
                <h3>Live</h3>
                <ul>
                  <li>
                    Iris sandbox fee rates for the selected source testnet →
                    Arc route.
                  </li>
                  <li>
                    Iris sandbox message lookup by source transaction hash and
                    attestation lookup by message hash.
                  </li>
                  <li>
                    Arc Testnet <code>eth_chainId</code> and{" "}
                    <code>eth_blockNumber</code> from the official RPC.
                  </li>
                  <li>
                    Every reading is fetched server-side with no caching and
                    stamped in UTC.
                  </li>
                </ul>
              </div>
              <div className="boundary-col">
                <h3>Reference</h3>
                <ul>
                  <li>
                    Fee and receive figures apply the live minimum rate to your
                    amount. Circle sets the final fee at attestation.
                  </li>
                  <li>
                    Attestation windows are Circle’s published averages for
                    source-chain families, used here as testnet reference
                    framing.
                  </li>
                  <li>
                    Arc’s ~$0.001 transfer cost is a documented design target,
                    not a live quote.
                  </li>
                </ul>
              </div>
              <div className="boundary-col">
                <h3>Out of scope</h3>
                <ul>
                  <li>
                    No wallet connection, signing, contract calls, or real
                    transfers. No mainnet funds.
                  </li>
                  <li>
                    Destinations other than Arc Testnet, Forwarding Service,
                    and upfront fees are not covered.
                  </li>
                  <li>
                    Source transaction lookups check only the four testnet
                    domains (6, 0, 3, 2). Message-hash lookups return status
                    only via Circle’s V1 endpoint.
                  </li>
                  <li>No accounts, analytics, cookies, or stored inputs.</li>
                </ul>
              </div>
            </div>

            <div className="sample-strip">
              <p>
                <span className="stamp stamp-muted">Sample</span>{" "}
                Real Base Sepolia → Arc Testnet burn of 0.03 USDC, included as
                the single demo hash. The tracker queries Iris live when it is
                loaded.
              </p>
              <p className="sample-links">
                {sampleSourceUrl && (
                  <ExternalLink href={sampleSourceUrl}>
                    Source tx on Blockscout
                  </ExternalLink>
                )}
                <ExternalLink href={sampleMintUrl}>
                  Mint tx on Arc explorer
                </ExternalLink>
              </p>
            </div>

            <div className="sources-block">
              <div className="sources-head">
                <h3 className="block-title">Primary sources</h3>
                <p>All accessed {ACCESS_DATE}.</p>
              </div>
              <ol className="source-list">
                {PRIMARY_SOURCES.map((source, index) => (
                  <li key={source.href}>
                    <span className="source-index">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span>
                      <ExternalLink href={source.href}>
                        {source.label}
                      </ExternalLink>
                      <span className="source-detail"> — {source.note}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <p className="footer-brand">
            <ArcMark size={22} className="footer-mark" />
            <span>
              <strong>ArcRoute</strong> — read-only CCTP testnet preflight.
            </span>
          </p>
          <p className="footer-note">
            Independent project. Not affiliated with Circle or Arc. No funds
            can move from this page.
          </p>
        </div>
      </footer>
    </>
  );
}
