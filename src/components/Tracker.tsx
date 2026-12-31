"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  ARC_TESTNET,
  SAMPLE_TRANSFER,
  explorerTxUrl,
  getSourceByDomain,
} from "@/lib/chains";
import { requestApi } from "@/lib/client";
import { formatUtcClock, shortHash } from "@/lib/format";
import { formatUsdcMicro } from "@/lib/planner";
import type {
  AttestationResult,
  LookupType,
  MessageHashResult,
  TxResult,
} from "@/lib/types";
import { normalizeHash } from "@/lib/validation";
import { ExternalLink } from "./ExternalLink";
import {
  AlertIcon,
  CheckIcon,
  ClockIcon,
  InfoIcon,
  RouteIcon,
} from "./Icons";

type LookupState =
  | { phase: "idle" }
  | { phase: "invalid"; message: string }
  | { phase: "loading"; type: LookupType; hash: string }
  | { phase: "success"; type: LookupType; hash: string; result: AttestationResult }
  | { phase: "not_found"; type: LookupType; hash: string; message: string }
  | { phase: "error"; type: LookupType; hash: string; message: string };

function parseMicro(value: string | null): bigint | null {
  if (value === null || !/^\d+$/.test(value)) {
    return null;
  }
  try {
    return BigInt(value);
  } catch {
    return null;
  }
}

function formatMicro(value: string | null): string {
  const micro = parseMicro(value);
  return micro === null ? "Not reported" : `${formatUsdcMicro(micro)} USDC`;
}

function domainName(domain: number | null): string {
  if (domain === null) {
    return "Unknown domain";
  }
  if (domain === ARC_TESTNET.domain) {
    return "Arc Testnet";
  }
  return getSourceByDomain(domain)?.name ?? `Domain ${domain}`;
}

function delayReasonText(reason: string): string {
  switch (reason) {
    case "insufficient_fee":
      return "Circle reports that the fee offered did not meet the Fast Transfer requirement, so the message is delayed.";
    case "amount_above_max":
      return "Circle reports that the transfer amount exceeded a maximum set for Fast Transfer.";
    default:
      return "Circle Iris reported this delay reason. See the messages API reference for its meaning.";
  }
}

function TxResultView({
  result,
  isSample,
}: {
  result: TxResult;
  isSample: boolean;
}) {
  const source = getSourceByDomain(result.sourceDomain);
  const complete = result.status === "complete";
  const destinationIsArc = result.destinationDomain === ARC_TESTNET.domain;
  const destinationLabel = domainName(result.destinationDomain);
  const statusLabel = complete ? "Complete" : "Pending confirmation";

  return (
    <div className={`result-panel ${complete ? "is-ok" : "is-pending"}`}>
      <p className="sr-only" role="status">
        Lookup complete. Iris status: {statusLabel}.
      </p>
      <div className="result-head">
        <span className={`stamp ${complete ? "stamp-ok" : "stamp-pending"}`}>
          {complete ? <CheckIcon size={13} /> : <ClockIcon size={13} />}
          {statusLabel}
        </span>
        {isSample && <span className="stamp stamp-muted">Sample transaction</span>}
      </div>
      <h4 className="result-title-lg">
        {complete ? "Attestation complete" : "Waiting on finality"}
      </h4>
      <p className="result-sub">
        {complete
          ? "Circle Iris reports this message as complete. If an Arc mint transaction is recorded below, the transfer has also been minted on Arc."
          : "Iris reports pending_confirmations. The signed attestation is issued once the chosen finality threshold is reached."}
      </p>
      <p className="result-hash">
        <span className="micro-label">Source tx hash</span>
        <code>{result.sourceTxHash}</code>
      </p>

      <dl className="ledger ledger-result">
        <div className="ledger-row">
          <dt>Route</dt>
          <dd>
            {source?.name ?? `Domain ${result.sourceDomain}`} → {destinationLabel}
          </dd>
        </div>
        <div className="ledger-row">
          <dt>Amount</dt>
          <dd>{formatMicro(result.amountMicro)}</dd>
        </div>
        <div className="ledger-row">
          <dt>Fee executed</dt>
          <dd>{formatMicro(result.feeExecutedMicro)}</dd>
        </div>
        {result.maxFeeMicro !== null && (
          <div className="ledger-row">
            <dt>Max fee set</dt>
            <dd>{formatMicro(result.maxFeeMicro)}</dd>
          </div>
        )}
        <div className="ledger-row">
          <dt>Attestation</dt>
          <dd>
            {result.attestationAvailable
              ? `Signed · ${result.attestationPreview ?? "0x…"}`
              : "Not signed yet"}
          </dd>
        </div>
        <div className="ledger-row">
          <dt>Arc mint tx</dt>
          <dd>
            {result.destinationMintTxHash
              ? shortHash(result.destinationMintTxHash)
              : "Not in this response"}
          </dd>
        </div>
        {result.cctpVersion !== null && (
          <div className="ledger-row">
            <dt>CCTP version</dt>
            <dd>
              v{result.cctpVersion}
              {result.messageCount > 1
                ? ` · ${result.messageCount} messages, showing Arc-destined`
                : ""}
            </dd>
          </div>
        )}
        {result.forwardState !== null && (
          <div className="ledger-row">
            <dt>Forward state</dt>
            <dd>{result.forwardState}</dd>
          </div>
        )}
      </dl>

      {result.destinationDomain !== null && !destinationIsArc && (
        <p className="result-note">
          This CCTP message is routed to {destinationLabel}, not Arc Testnet
          (domain {ARC_TESTNET.domain}).
        </p>
      )}

      {result.delayReason !== null && (
        <p className="result-note">
          <strong>Delay reason: <code>{result.delayReason}</code>.</strong>{" "}
          {delayReasonText(result.delayReason)}
        </p>
      )}

      <div className="result-links">
        {source && (
          <ExternalLink
            href={explorerTxUrl(source.explorerBase, result.sourceTxHash)}
          >
            View source tx
          </ExternalLink>
        )}
        {result.destinationMintTxHash && (
          <ExternalLink
            href={explorerTxUrl(
              ARC_TESTNET.explorerBase,
              result.destinationMintTxHash,
            )}
          >
            View Arc mint tx
          </ExternalLink>
        )}
        <ExternalLink href={result.sourceUrl}>Open Iris JSON</ExternalLink>
      </div>
      <p className="result-provenance">
        Iris sandbox · read {formatUtcClock(result.fetchedAt)}
      </p>
    </div>
  );
}

function MessageResultView({ result }: { result: MessageHashResult }) {
  const complete = result.status === "complete";
  const statusLabel = complete ? "Complete" : "Pending confirmation";

  return (
    <div className={`result-panel ${complete ? "is-ok" : "is-pending"}`}>
      <p className="sr-only" role="status">
        Lookup complete. Iris status: {statusLabel}.
      </p>
      <div className="result-head">
        <span className={`stamp ${complete ? "stamp-ok" : "stamp-pending"}`}>
          {complete ? <CheckIcon size={13} /> : <ClockIcon size={13} />}
          {statusLabel}
        </span>
        <span className="stamp stamp-muted">Attestation status only</span>
      </div>
      <h4 className="result-title-lg">
        {complete ? "Attestation is signed" : "Attestation is still pending"}
      </h4>
      <p className="result-sub">
        {complete
          ? "Circle Iris returned a signed attestation for this message hash."
          : "Iris reports pending_confirmations for this message hash. No signature is available yet."}
      </p>
      <p className="result-hash">
        <span className="micro-label">Circle message hash</span>
        <code>{result.messageHash}</code>
      </p>

      <dl className="ledger ledger-result">
        <div className="ledger-row">
          <dt>Status reported</dt>
          <dd>{result.rawStatus}</dd>
        </div>
        <div className="ledger-row">
          <dt>Attestation</dt>
          <dd>
            {result.attestationAvailable
              ? `Signed · ${result.attestationPreview ?? "0x…"}`
              : "Not signed yet"}
          </dd>
        </div>
      </dl>

      <p className="result-note">
        Message-hash lookups use Circle’s documented V1 attestation endpoint,
        which returns attestation status only. To see the route, amount, fee,
        and mint record, look up the source transaction hash instead.
      </p>

      <div className="result-links">
        <ExternalLink href={result.sourceUrl}>Open Iris JSON</ExternalLink>
      </div>
      <p className="result-provenance">
        Iris sandbox · read {formatUtcClock(result.fetchedAt)}
      </p>
    </div>
  );
}

export function Tracker() {
  const [mode, setMode] = useState<LookupType>("tx");
  const [input, setInput] = useState("");
  const [state, setState] = useState<LookupState>({ phase: "idle" });
  const sequenceRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      sequenceRef.current += 1;
      abortRef.current?.abort();
    };
  }, []);

  const cancelPending = useCallback(() => {
    sequenceRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
  }, []);

  const runLookup = useCallback(async (type: LookupType, hash: string) => {
    sequenceRef.current += 1;
    const sequence = sequenceRef.current;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setState({ phase: "loading", type, hash });

    const result = await requestApi<AttestationResult>(
      `/api/cctp/attestation?type=${type}&hash=${encodeURIComponent(hash)}`,
      { signal: controller.signal },
    );

    if (sequence !== sequenceRef.current) {
      return;
    }
    if (result.ok) {
      const data = result.data;
      const kind =
        typeof data === "object" && data !== null
          ? (data as { kind?: unknown }).kind
          : undefined;
      if (kind !== type) {
        setState({
          phase: "error",
          type,
          hash,
          message: "ArcRoute received a mismatched lookup response.",
        });
        return;
      }
      setState({ phase: "success", type, hash, result: data });
      return;
    }
    if (result.aborted) {
      return;
    }
    if (result.status === 404 || result.code === "not_found") {
      setState({
        phase: "not_found",
        type,
        hash,
        message: result.message,
      });
      return;
    }
    setState({ phase: "error", type, hash, message: result.message });
  }, []);

  function resetToIdle() {
    cancelPending();
    setState({ phase: "idle" });
  }

  function handleModeChange(next: LookupType) {
    if (next === mode) {
      return;
    }
    setMode(next);
    if (state.phase !== "idle") {
      resetToIdle();
    }
  }

  function handleInputChange(value: string) {
    setInput(value);
    if (state.phase !== "idle") {
      resetToIdle();
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalized = normalizeHash(input);
    if (!normalized.ok) {
      cancelPending();
      setState({ phase: "invalid", message: normalized.error });
      return;
    }
    void runLookup(mode, normalized.hash);
  }

  function handleLoadSample() {
    setMode("tx");
    setInput(SAMPLE_TRANSFER.hash);
    void runLookup("tx", SAMPLE_TRANSFER.hash);
  }

  const isLoading = state.phase === "loading";
  const inlineError = state.phase === "invalid" ? state.message : null;
  const isSample =
    state.phase === "success" &&
    state.type === "tx" &&
    state.hash === SAMPLE_TRANSFER.hash;

  return (
    <div className="sheet tracker-card">
      <div className="sheet-head">
        <div>
          <p className="sheet-kicker">Circle Iris sandbox</p>
          <h3 className="sheet-title">Track a transfer</h3>
        </div>
        <span className="stamp stamp-muted">Read-only lookup</span>
      </div>

      <form className="tracker-form" onSubmit={handleSubmit} noValidate>
        <fieldset className="mode-fieldset">
          <legend className="field-label">Lookup by</legend>
          <div className="segmented">
            <label className="segment">
              <input
                className="segment-input"
                type="radio"
                name="lookup-type"
                value="tx"
                checked={mode === "tx"}
                onChange={() => handleModeChange("tx")}
              />
              <span className="segment-surface">Source tx hash</span>
            </label>
            <label className="segment">
              <input
                className="segment-input"
                type="radio"
                name="lookup-type"
                value="message"
                checked={mode === "message"}
                onChange={() => handleModeChange("message")}
              />
              <span className="segment-surface">Message hash</span>
            </label>
          </div>
        </fieldset>

        <div className="field">
          <label className="field-label" htmlFor="tracker-hash">
            {mode === "tx" ? "Source transaction hash" : "Circle message hash"}
          </label>
          <input
            id="tracker-hash"
            className={`control control-mono${inlineError ? " is-invalid" : ""}`}
            type="text"
            inputMode="text"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            placeholder="0x + 64 hex characters"
            value={input}
            onChange={(event) => handleInputChange(event.target.value)}
            aria-invalid={inlineError ? true : undefined}
            aria-describedby={
              inlineError ? "tracker-hint tracker-hash-error" : "tracker-hint"
            }
          />
          <p className="field-hint" id="tracker-hint">
            {mode === "tx"
              ? "Checked on Iris for Base, Ethereum, Arbitrum, and OP Sepolia (domains 6, 0, 3, and 2)."
              : "Uses Circle’s documented V1 attestation endpoint and returns status only."}
          </p>
          {inlineError && (
            <p className="field-error" id="tracker-hash-error" role="alert">
              <AlertIcon size={16} />
              <span>{inlineError}</span>
            </p>
          )}
        </div>

        <div className="tracker-actions">
          <button
            type="submit"
            className="button button-primary"
            disabled={isLoading}
          >
            {isLoading ? (
              "Checking…"
            ) : (
              <>
                <RouteIcon size={17} />
                Track transfer
              </>
            )}
          </button>
        </div>
      </form>

      <div className="sample-row">
        <div>
          <p className="sample-title">
            Sample transaction
            <span className="stamp stamp-muted stamp-small">Sample</span>
          </p>
          <p className="sample-desc">
            Real Base Sepolia → Arc Testnet transfer of 0.03 USDC. Loads the
            hash and runs a live Iris lookup.
          </p>
        </div>
        <button
          type="button"
          className="button button-quiet"
          onClick={handleLoadSample}
          disabled={isLoading}
        >
          Load sample tx
        </button>
      </div>

      <div className="tracker-result" aria-busy={isLoading}>
        {state.phase === "idle" && (
          <div className="result-empty">
            <span className="result-icon" aria-hidden="true">
              <RouteIcon size={20} />
            </span>
            <div>
              <p className="result-title">No lookup yet</p>
              <p className="result-text">
                Paste a source transaction hash to see the route, amount, fee,
                and Arc mint record. Source lookups check CCTP domains 6, 0, 3,
                and 2. A Circle message hash returns attestation status only.
              </p>
            </div>
          </div>
        )}

        {state.phase === "loading" && (
          <div className="result-loading" role="status">
            <div>
              <p className="result-title">Checking Circle Iris…</p>
              <p className="result-text">
                {state.type === "tx"
                  ? "Querying Base, Ethereum, Arbitrum, and OP Sepolia on the sandbox."
                  : "Querying the sandbox attestation endpoint."}
              </p>
            </div>
          </div>
        )}

        {state.phase === "success" &&
          (state.result.kind === "tx" ? (
            <TxResultView result={state.result} isSample={isSample} />
          ) : (
            <MessageResultView result={state.result} />
          ))}

        {state.phase === "not_found" && (
          <div className="result-alert is-info" role="status">
            <div className="result-alert-head">
              <InfoIcon size={18} />
              <h4>No CCTP message found</h4>
            </div>
            <p>
              {state.type === "tx"
                ? "Circle Iris had no message for that transaction hash on the four supported testnet domains: Base, Ethereum, Arbitrum, and OP Sepolia."
                : "Circle Iris has no attestation record for that message hash on the sandbox. Check the hash, or try the source transaction hash instead."}
            </p>
            <button
              type="button"
              className="button button-quiet button-compact"
              onClick={() => void runLookup(state.type, state.hash)}
            >
              Check again
            </button>
          </div>
        )}

        {state.phase === "error" && (
          <div className="result-alert" role="alert">
            <div className="result-alert-head">
              <AlertIcon size={18} />
              <h4>Circle Iris lookup failed</h4>
            </div>
            <p>{state.message} Your input is unchanged.</p>
            <button
              type="button"
              className="button button-quiet button-compact"
              onClick={() => void runLookup(state.type, state.hash)}
            >
              Retry lookup
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
