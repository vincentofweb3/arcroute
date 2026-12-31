export type FetchLike = (
  input: string | URL | Request,
  init?: RequestInit,
) => Promise<Response>;

export type UpstreamService = "iris" | "arc";
export type UpstreamErrorKind = "timeout" | "network" | "http" | "invalid_response";

export class UpstreamError extends Error {
  readonly service: UpstreamService;
  readonly kind: UpstreamErrorKind;
  readonly status?: number;

  constructor(
    service: UpstreamService,
    kind: UpstreamErrorKind,
    message: string,
    status?: number,
  ) {
    super(message);
    this.name = "UpstreamError";
    this.service = service;
    this.kind = kind;
    this.status = status;
  }
}

export const UPSTREAM_TIMEOUT_MS = 8_000;

function isAbortLike(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }
  return (
    error.name === "TimeoutError" ||
    error.name === "AbortError" ||
    error.message.toLowerCase().includes("aborted")
  );
}

/**
 * Small JSON fetch wrapper for public read-only upstreams with bounded timeout
 * and normalized failures. Malformed JSON is returned as null so callers can
 * reject it as an invalid response.
 */
export async function requestJson(
  url: string,
  init: RequestInit,
  options: {
    service: UpstreamService;
    fetchImpl?: FetchLike;
    timeoutMs?: number;
  },
): Promise<{ status: number; body: unknown }> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? UPSTREAM_TIMEOUT_MS;

  let response: Response;
  try {
    response = await fetchImpl(url, {
      ...init,
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    if (isAbortLike(error)) {
      throw new UpstreamError(
        options.service,
        "timeout",
        `${options.service} request timed out after ${timeoutMs} ms.`,
      );
    }
    throw new UpstreamError(
      options.service,
      "network",
      `${options.service} request could not be completed.`,
    );
  }

  let body: unknown = null;
  try {
    const text = await response.text();
    body = text === "" ? null : JSON.parse(text);
  } catch {
    body = null;
  }

  return { status: response.status, body };
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
