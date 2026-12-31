export type ApiResult<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      aborted: boolean;
      status: number;
      code: string;
      message: string;
    };

function readErrorEnvelope(body: unknown): { code?: string; message?: string } {
  if (typeof body !== "object" || body === null) {
    return {};
  }
  const error = (body as { error?: unknown }).error;
  if (typeof error !== "object" || error === null) {
    return {};
  }
  const record = error as { code?: unknown; message?: unknown };
  return {
    code: typeof record.code === "string" ? record.code : undefined,
    message: typeof record.message === "string" ? record.message : undefined,
  };
}

/** Browser-side JSON request with normalized errors and no-store fetches. */
export async function requestApi<T>(
  url: string,
  init: RequestInit = {},
): Promise<ApiResult<T>> {
  let response: Response;
  try {
    response = await fetch(url, { ...init, cache: "no-store" });
  } catch {
    if (init.signal?.aborted) {
      return {
        ok: false,
        aborted: true,
        status: 0,
        code: "aborted",
        message: "Request cancelled.",
      };
    }
    return {
      ok: false,
      aborted: false,
      status: 0,
      code: "network_error",
      message:
        "Could not reach the ArcRoute server. Check your connection and try again.",
    };
  }

  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (response.ok) {
    if (body === null) {
      return {
        ok: false,
        aborted: false,
        status: response.status,
        code: "invalid_response",
        message: "ArcRoute returned an unreadable response.",
      };
    }
    return { ok: true, data: body as T };
  }

  const envelope = readErrorEnvelope(body);
  return {
    ok: false,
    aborted: false,
    status: response.status,
    code: envelope.code ?? `http_${response.status}`,
    message:
      envelope.message ??
      (response.status === 404
        ? "Nothing was found for that request."
        : "ArcRoute could not complete that request. Try again."),
  };
}
