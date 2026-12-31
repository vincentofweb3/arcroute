"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ARC_TESTNET,
  DEFAULT_SOURCE_ID,
  SOURCE_CHAINS,
  SOURCE_LINKS,
  getSourceChain,
  type SourceId,
} from "@/lib/chains";
import { requestApi, type ApiResult } from "@/lib/client";
import { formatUtcClock } from "@/lib/format";
import {
  DEFAULT_AMOUNT_INPUT,
  computeRouteEstimate,
  formatBps,
  formatBpsPercent,
  formatUsdcMicro,
  parseUsdcAmount,
} from "@/lib/planner";
import type { FeesResponse, TransferMode } from "@/lib/types";
import { ExternalLink } from "./ExternalLink";
import { AlertIcon, ChevronDownIcon } from "./Icons";

type FeeState =
  | { status: "loading" }
  | { status: "ready"; data: FeesResponse }
  | { status: "error"; message: string };

function isFeesPayload(value: unknown): value is FeesResponse {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const record = value as Record<string, unknown>;
  const fast = record.fast as Record<string, unknown> | undefined;
  const standard = record.standard as Record<string, unknown> | undefined;
  return (
    typeof record.sourceDomain === "number" &&
    typeof record.destinationDomain === "number" &&
    typeof record.fetchedAt === "string" &&
    typeof record.sourceUrl === "string" &&
    typeof fast?.minimumFeeBps === "number" &&
    Number.isFinite(fast.minimumFeeBps) &&
    fast.minimumFeeBps >= 0 &&
    typeof standard?.minimumFeeBps === "number" &&
    Number.isFinite(standard.minimumFeeBps) &&
    standard.minimumFeeBps >= 0
  );
}

export function Planner() {
  const [sourceId, setSourceId] = useState<SourceId>(DEFAULT_SOURCE_ID);
  const [amountInput, setAmountInput] = useState(DEFAULT_AMOUNT_INPUT);
  const [mode, setMode] = useState<TransferMode>("fast");
  const [feeState, setFeeState] = useState<FeeState>({ status: "loading" });
  const feeSequence = useRef(0);
  const feeAbort = useRef<AbortController | null>(null);

  const chain = getSourceChain(sourceId) ?? SOURCE_CHAINS[0];

  const applyFeeResult = useCallback((result: ApiResult<FeesResponse>) => {
    if (result.ok) {
      if (!isFeesPayload(result.data)) {
        setFeeState({
          status: "error",
          message: "The fee service returned an unexpected payload.",
        });
        return;
      }
      setFeeState({ status: "ready", data: result.data });
      return;
    }

    if (!result.aborted) {
      setFeeState({ status: "error", message: result.message });
    }
  }, []);

  useEffect(() => {
    feeSequence.current += 1;
    const sequence = feeSequence.current;
    feeAbort.current?.abort();
    const controller = new AbortController();
    feeAbort.current = controller;

    void requestApi<FeesResponse>(
      `/api/cctp/fees?source=${encodeURIComponent(DEFAULT_SOURCE_ID)}`,
      { signal: controller.signal },
    ).then((result) => {
      if (sequence === feeSequence.current) {
        applyFeeResult(result);
      }
    });

    return () => {
      feeSequence.current += 1;
      controller.abort();
    };
  }, [applyFeeResult]);

  function startFeeLoad(id: SourceId) {
    if (!getSourceChain(id)) {
      return;
    }
    feeSequence.current += 1;
    const sequence = feeSequence.current;
    feeAbort.current?.abort();
    const controller = new AbortController();
    feeAbort.current = controller;
    setFeeState({ status: "loading" });

    void requestApi<FeesResponse>(
      `/api/cctp/fees?source=${encodeURIComponent(id)}`,
      { signal: controller.signal },
    ).then((result) => {
      if (sequence === feeSequence.current) {
        applyFeeResult(result);
      }
    });
  }

  function handleSourceChange(nextId: string) {
    const next = getSourceChain(nextId);
    if (!next || next.id === sourceId) {
      return;
    }
    setSourceId(next.id);
    startFeeLoad(next.id);
  }

  const parsed = useMemo(() => parseUsdcAmount(amountInput), [amountInput]);
  const amountError = parsed.ok ? null : parsed.error;

  const fastBps =
    feeState.status === "ready" ? feeState.data.fast.minimumFeeBps : null;
  const standardBps =
    feeState.status === "ready" ? feeState.data.standard.minimumFeeBps : 0;
  const appliedBps = mode === "fast" ? fastBps : standardBps;

  const estimate =
    parsed.ok && appliedBps !== null
      ? computeRouteEstimate(parsed.micro, appliedBps)
      : null;

  const attestationWindow =
    mode === "fast" ? chain.fastWindow : chain.standardWindow;
  const attestationShort =
    mode === "fast" ? `${chain.fastShort} ref.` : chain.standardShort;

  const feeRateLabel =
    mode === "fast"
      ? fastBps !== null
        ? ` (Fast, ${formatBps(fastBps)} bps)`
        : " (Fast)"
      : ` (Standard, ${formatBps(standardBps)} bps)`;

  const provenanceUrl =
    feeState.status === "ready"
      ? feeState.data.sourceUrl.replace(/^https:\/\//, "")
      : null;

  return (
    <div className="sheet planner-card" id="planner-form">
      <div className="sheet-head">
        <div>
          <p className="sheet-kicker">Testnet preflight · read-only</p>
          <h2 className="sheet-title">Plan the route</h2>
        </div>
        <span className="stamp stamp-accent">Reference estimate</span>
      </div>

      <form
        className="planner-form"
        onSubmit={(event) => event.preventDefault()}
        noValidate
      >
        <div className="form-row form-row-split">
          <div className="field">
            <label className="field-label" htmlFor="source-chain">
              Source testnet
            </label>
            <div className="select-wrap">
              <select
                id="source-chain"
                className="control select-control"
                value={sourceId}
                onChange={(event) => handleSourceChange(event.target.value)}
              >
                {SOURCE_CHAINS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
              <ChevronDownIcon size={18} className="select-chevron" />
            </div>
            <p className="field-hint" id="source-hint">
              CCTP domain {chain.domain} · chain ID {chain.chainId}
            </p>
          </div>

          <div className="field">
            <span className="field-label" id="destination-label">
              Destination
            </span>
            <div
              className="destination-box"
              aria-labelledby="destination-label"
            >
              <span className="destination-name">Arc Testnet</span>
              <span className="destination-meta">
                Domain {ARC_TESTNET.domain} · chain ID {ARC_TESTNET.chainId}
              </span>
            </div>
            <p className="field-hint">Fixed for this planner</p>
          </div>
        </div>

        <div className="field">
          <label className="field-label" htmlFor="amount">
            Amount to send
          </label>
          <div className="amount-wrap">
            <input
              id="amount"
              className={`control control-mono amount-input${amountError ? " is-invalid" : ""}`}
              type="text"
              inputMode="decimal"
              autoComplete="off"
              spellCheck={false}
              placeholder="0.00"
              value={amountInput}
              onChange={(event) => setAmountInput(event.target.value)}
              aria-invalid={amountError ? true : undefined}
              aria-describedby={
                amountError ? "amount-hint amount-error" : "amount-hint"
              }
            />
            <span className="amount-suffix" aria-hidden="true">
              USDC
            </span>
          </div>
          <p className="field-hint" id="amount-hint">
            Digits and a decimal point only · up to 1,000,000 USDC · 6 decimals
          </p>
          {amountError && (
            <p className="field-error" id="amount-error" role="alert">
              <AlertIcon size={16} />
              <span>{amountError}</span>
            </p>
          )}
        </div>

        <fieldset className="mode-fieldset">
          <legend className="field-label">Transfer mode</legend>
          <div className="mode-options">
            <label className="mode-option">
              <input
                className="mode-input"
                type="radio"
                name="transfer-mode"
                value="fast"
                checked={mode === "fast"}
                onChange={() => setMode("fast")}
              />
              <span className="mode-surface">
                <span className="mode-top">
                  <span className="mode-name">Fast Transfer</span>
                  <span className="mode-dot" aria-hidden="true" />
                </span>
                <span className="mode-meta">
                  <span>Live protocol fee</span>
                  <span className="mode-time">{chain.fastShort} ref.</span>
                </span>
              </span>
            </label>
            <label className="mode-option">
              <input
                className="mode-input"
                type="radio"
                name="transfer-mode"
                value="standard"
                checked={mode === "standard"}
                onChange={() => setMode("standard")}
              />
              <span className="mode-surface">
                <span className="mode-top">
                  <span className="mode-name">Standard Transfer</span>
                  <span className="mode-dot" aria-hidden="true" />
                </span>
                <span className="mode-meta">
                  <span>Free for USDC</span>
                  <span className="mode-time">{chain.standardShort} ref.</span>
                </span>
              </span>
            </label>
          </div>
        </fieldset>
      </form>

      <div
        className="estimate"
        aria-busy={feeState.status === "loading"}
        aria-label="Route estimate"
      >
        <div className="estimate-head">
          <h3 className="micro-heading">Route estimate</h3>
          <span className="stamp stamp-accent">Not a live quote</span>
        </div>

        <dl className="ledger">
          <div className="ledger-row">
            <dt>You send</dt>
            <dd>
              {parsed.ok ? `${formatUsdcMicro(parsed.micro)} USDC` : "—"}
            </dd>
          </div>
          <div className="ledger-row">
            <dt>Protocol fee{feeRateLabel}</dt>
            <dd>
              {estimate
                ? estimate.feeMicro === 0n
                  ? "0.00 USDC"
                  : `− ${formatUsdcMicro(estimate.feeMicro)} USDC`
                : "—"}
            </dd>
          </div>
          <div className="ledger-row ledger-row-total">
            <dt>Estimated receive on Arc</dt>
            <dd>
              {estimate ? `${formatUsdcMicro(estimate.receiveMicro)} USDC` : "—"}
            </dd>
          </div>
          <div className="ledger-row">
            <dt>Circle attestation window (ref.)</dt>
            <dd className="ledger-window">{attestationWindow}</dd>
          </div>
        </dl>

        {feeState.status === "loading" && (
          <p className="estimate-status" role="status">
            <span>
              Reading Circle’s fee API for domain {chain.domain} →{" "}
              {ARC_TESTNET.domain}
              {mode === "standard"
                ? " — Standard uses Circle’s documented free rate meanwhile."
                : "…"}
            </span>
          </p>
        )}

        {feeState.status === "ready" && (
          <>
            <p className="estimate-status" role="status">
              <span className="status-mark" aria-hidden="true" />
              <span>
                Fee rate read from Iris sandbox at{" "}
                {formatUtcClock(feeState.data.fetchedAt)}.{" "}
                <ExternalLink href={SOURCE_LINKS.fees}>
                  How Circle sets fees
                </ExternalLink>
              </span>
            </p>
            <p className="provenance">
              <code>{provenanceUrl}</code>
              {mode === "fast" && fastBps !== null && (
                <span>
                  {" "}
                  · Fast rate {formatBps(fastBps)} bps (
                  {formatBpsPercent(fastBps)})
                </span>
              )}
            </p>
          </>
        )}

        {feeState.status === "error" && mode === "fast" && (
          <div className="estimate-alert" role="alert">
            <AlertIcon size={18} />
            <div>
              <p className="estimate-alert-title">Fast fee unavailable</p>
              <p className="estimate-alert-text">
                {feeState.message} Fast estimates stay blank until the fee API
                answers.
              </p>
              <button
                type="button"
                className="button button-quiet button-compact"
                onClick={() => startFeeLoad(sourceId)}
              >
                Retry fee read
              </button>
            </div>
          </div>
        )}

        {feeState.status === "error" && mode === "standard" && (
          <div className="estimate-alert is-notice" role="alert">
            <AlertIcon size={18} />
            <div>
              <p className="estimate-alert-title">Live fee API unavailable</p>
              <p className="estimate-alert-text">
                {feeState.message} Standard estimates still use Circle’s
                documented 0 bps (free) rate for USDC.
              </p>
              <button
                type="button"
                className="button button-quiet button-compact"
                onClick={() => startFeeLoad(sourceId)}
              >
                Retry fee read
              </button>
            </div>
          </div>
        )}

        <p className="estimate-caveat">
          Reference estimate, not a live quote. Circle sets the final fee at
          attestation, and source-chain gas is not included.
        </p>
      </div>

      <div className="route-rail">
        <div className="rail-head">
          <h3 className="micro-heading">Route rail</h3>
          <span className="rail-note">Source-family timing reference</span>
        </div>
        <svg
          className="rail-svg"
          viewBox="0 0 600 56"
          preserveAspectRatio="xMidYMid meet"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M12 46H588" stroke="var(--line)" strokeWidth="1" />
          <path
            d="M30 46 A 270 30 0 0 1 570 46"
            fill="none"
            stroke="var(--line-strong)"
            strokeWidth="1.5"
          />
          <path
            d="M30 46v-6M300 16v-6M570 46v-6"
            stroke="var(--ink)"
            strokeWidth="1.5"
          />
          <circle
            cx="30"
            cy="46"
            r="4"
            fill="var(--surface)"
            stroke="var(--ink)"
            strokeWidth="1.5"
          />
          <circle
            cx="300"
            cy="16"
            r="4.5"
            fill="var(--surface)"
            stroke="var(--ink)"
            strokeWidth="1.5"
          />
          <circle cx="300" cy="16" r="1.5" fill="var(--ink)" />
          <circle
            cx="570"
            cy="46"
            r="5"
            fill="var(--accent)"
            stroke="var(--ink)"
            strokeWidth="1.5"
          />
        </svg>
        <ol className="rail-steps">
          <li className="rail-step">
            <p className="rail-step-label">01 · Burn</p>
            <p className="rail-step-detail">
              USDC on {chain.name} · domain {chain.domain}
            </p>
          </li>
          <li className="rail-step">
            <p className="rail-step-label">02 · Attest</p>
            <p className="rail-step-detail">
              {mode === "fast" ? "Fast" : "Standard"} · {attestationShort}
            </p>
          </li>
          <li className="rail-step">
            <p className="rail-step-label">03 · Mint</p>
            <p className="rail-step-detail">
              USDC on Arc Testnet · domain {ARC_TESTNET.domain}
            </p>
          </li>
        </ol>
        <p className="fine-print">
          Timings are Circle’s published averages for the source-chain family,
          not a testnet guarantee.
        </p>
      </div>
    </div>
  );
}
