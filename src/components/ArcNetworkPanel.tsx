"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ARC_TESTNET } from "@/lib/chains";
import { requestApi, type ApiResult } from "@/lib/client";
import { formatBlockNumber, formatUtcClock } from "@/lib/format";
import type { ArcNetworkResponse } from "@/lib/types";
import { ExternalLink } from "./ExternalLink";
import {
  AlertIcon,
  ArcMark,
  ClockIcon,
  RefreshIcon,
} from "./Icons";

type ArcState =
  | { phase: "loading" }
  | { phase: "ready"; data: ArcNetworkResponse }
  | { phase: "refreshing"; data: ArcNetworkResponse }
  | {
      phase: "stale";
      data: ArcNetworkResponse;
      message: string;
      failedAt: string;
    }
  | { phase: "error"; message: string };

function isArcPayload(value: unknown): value is ArcNetworkResponse {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record.network === "string" &&
    typeof record.chainId === "number" &&
    typeof record.chainIdHex === "string" &&
    typeof record.blockNumber === "string" &&
    /^\d+$/.test(record.blockNumber) &&
    typeof record.fetchedAt === "string" &&
    typeof record.rpcUrl === "string"
  );
}

function withFailure(previous: ArcState, message: string): ArcState {
  if (
    previous.phase === "ready" ||
    previous.phase === "refreshing" ||
    previous.phase === "stale"
  ) {
    return {
      phase: "stale",
      data: previous.data,
      message,
      failedAt: new Date().toISOString(),
    };
  }
  return { phase: "error", message };
}

export function ArcNetworkPanel() {
  const [state, setState] = useState<ArcState>({ phase: "loading" });
  const sequenceRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  const applySnapshot = useCallback((result: ApiResult<ArcNetworkResponse>) => {
    if (result.ok) {
      if (!isArcPayload(result.data)) {
        setState((previous) =>
          withFailure(previous, "ArcRoute returned an unexpected network snapshot."),
        );
        return;
      }
      setState({ phase: "ready", data: result.data });
      return;
    }
    if (!result.aborted) {
      setState((previous) => withFailure(previous, result.message));
    }
  }, []);

  useEffect(() => {
    sequenceRef.current += 1;
    const sequence = sequenceRef.current;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    void requestApi<ArcNetworkResponse>("/api/arc/network", {
      signal: controller.signal,
    }).then((result) => {
      if (sequence === sequenceRef.current) {
        applySnapshot(result);
      }
    });

    return () => {
      sequenceRef.current += 1;
      controller.abort();
    };
  }, [applySnapshot]);

  function startLoad() {
    sequenceRef.current += 1;
    const sequence = sequenceRef.current;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setState((previous) => {
      if (
        previous.phase === "ready" ||
        previous.phase === "refreshing" ||
        previous.phase === "stale"
      ) {
        return { phase: "refreshing", data: previous.data };
      }
      return { phase: "loading" };
    });

    void requestApi<ArcNetworkResponse>("/api/arc/network", {
      signal: controller.signal,
    }).then((result) => {
      if (sequence === sequenceRef.current) {
        applySnapshot(result);
      }
    });
  }

  const data =
    state.phase === "ready" ||
    state.phase === "refreshing" ||
    state.phase === "stale"
      ? state.data
      : null;
  const isRefreshing = state.phase === "refreshing";

  return (
    <div className="arc-card" aria-busy={state.phase === "loading" || isRefreshing}>
      <svg
        className="arc-watermark"
        viewBox="0 0 260 140"
        aria-hidden="true"
        focusable="false"
      >
        <path
          d="M20 120 A 110 78 0 0 1 240 120"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <path
          d="M20 120v-10M130 42v-10M240 120v-10M10 120h240"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <circle cx="20" cy="120" r="4" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="130" cy="42" r="4" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="240" cy="120" r="5" fill="currentColor" />
      </svg>

      <div className="sheet-head arc-head">
        <div className="arc-identity">
          <ArcMark size={28} className="arc-logo" />
          <div>
            <p className="sheet-kicker">Live network</p>
            <h3 className="sheet-title">Arc Testnet</h3>
          </div>
        </div>
        {state.phase === "loading" && (
          <span className="stamp stamp-muted">Loading</span>
        )}
        {state.phase === "ready" && (
          <span className="stamp stamp-live">
            <span className="status-mark" aria-hidden="true" />
            Live
          </span>
        )}
        {state.phase === "refreshing" && (
          <span className="stamp stamp-muted">Refreshing</span>
        )}
        {state.phase === "stale" && (
          <span className="stamp stamp-stale">
            <ClockIcon size={13} />
            Stale
          </span>
        )}
        {state.phase === "error" && (
          <span className="stamp stamp-muted">
            <AlertIcon size={13} />
            Unavailable
          </span>
        )}
      </div>

      {state.phase === "loading" && (
        <div className="arc-loading" role="status">
          <div>
            <p className="arc-loading-title">Reading Arc Testnet RPC…</p>
            <p className="arc-loading-text">
              Calling eth_chainId and eth_blockNumber server-side.
            </p>
          </div>
        </div>
      )}

      {state.phase === "error" && (
        <div className="arc-body">
          <div className="arc-alert" role="alert">
            <div className="arc-alert-head">
              <AlertIcon size={18} />
              <h4>Could not read Arc Testnet</h4>
            </div>
            <p>{state.message}</p>
          </div>
          <div className="arc-actions">
            <button
              type="button"
              className="button button-on-dark"
              onClick={startLoad}
            >
              <RefreshIcon size={16} />
              Retry
            </button>
          </div>
          <p className="arc-foot">
            ArcRoute reads eth_chainId and eth_blockNumber from the official Arc
            Testnet RPC, server-side. No automatic polling.
          </p>
        </div>
      )}

      {data && (
        <div className="arc-body" aria-busy={isRefreshing}>
          {state.phase === "ready" && (
            <p className="sr-only" role="status">
              Arc Testnet reading updated. Latest block{" "}
              {formatBlockNumber(state.data.blockNumber)}, read at{" "}
              {formatUtcClock(state.data.fetchedAt)}.
            </p>
          )}
          {state.phase === "stale" && (
            <div className="arc-alert" role="alert">
              <div className="arc-alert-head">
                <AlertIcon size={18} />
                <h4>Refresh failed — showing last good reading</h4>
              </div>
              <p>
                {state.message} The snapshot below is from{" "}
                {formatUtcClock(state.data.fetchedAt)}; the refresh failed at{" "}
                {formatUtcClock(state.failedAt)}.
              </p>
            </div>
          )}

          <div className="arc-metric">
            <p className="micro-heading">Latest block</p>
            <p className="arc-block">{formatBlockNumber(data.blockNumber)}</p>
          </div>

          <dl className="arc-meta">
            <div>
              <dt>Chain ID</dt>
              <dd>
                {data.chainId}{" "}
                <span className="arc-hex">({data.chainIdHex})</span>
              </dd>
            </div>
            <div>
              <dt>Reading</dt>
              <dd>{formatUtcClock(data.fetchedAt)}</dd>
            </div>
            <div>
              <dt>Endpoint</dt>
              <dd>{data.rpcUrl.replace(/^https:\/\//, "")}</dd>
            </div>
            <div>
              <dt>Refresh</dt>
              <dd>Manual only</dd>
            </div>
          </dl>

          <div className="arc-actions">
            <button
              type="button"
              className="button button-on-dark"
              onClick={startLoad}
              disabled={isRefreshing}
            >
              <RefreshIcon size={16} />
              {isRefreshing
                ? "Refreshing…"
                : state.phase === "stale"
                  ? "Retry refresh"
                  : "Refresh"}
            </button>
            <ExternalLink
              href={ARC_TESTNET.explorerBase}
              className="arc-link"
            >
              Arc Testnet explorer
            </ExternalLink>
          </div>

          <p className="arc-foot">
            Read server-side from the official Arc Testnet RPC (eth_chainId,
            eth_blockNumber). No automatic polling.
          </p>
        </div>
      )}
    </div>
  );
}
