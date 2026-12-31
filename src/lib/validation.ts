import type { LookupType } from "./types";

const HASH_PATTERN = /^0[xX][0-9a-fA-F]{64}$/;
const HEX_QUANTITY_PATTERN = /^0x[0-9a-fA-F]+$/;

export type HashValidation =
  | { ok: true; hash: string }
  | { ok: false; error: string };

export function isLookupType(value: string | null): value is LookupType {
  return value === "tx" || value === "message";
}

export function isValidHash(value: string): boolean {
  return HASH_PATTERN.test(value);
}

/**
 * Trims and validates a 32-byte hex hash. Returns lowercase for consistent
 * upstream URLs and display.
 */
export function normalizeHash(raw: string): HashValidation {
  const value = raw.trim();

  if (value === "") {
    return {
      ok: false,
      error:
        "Enter a transaction hash or message hash, or load the labelled sample transaction.",
    };
  }

  if (!/^0[xX]/.test(value)) {
    return {
      ok: false,
      error: "A hash starts with 0x. Add the 0x prefix and use 64 hex characters.",
    };
  }

  if (!HASH_PATTERN.test(value)) {
    return {
      ok: false,
      error:
        "Use exactly 64 hexadecimal characters after 0x (66 characters total).",
    };
  }

  return { ok: true, hash: value.toLowerCase() };
}

export function isValidHexQuantity(value: unknown): value is string {
  return typeof value === "string" && HEX_QUANTITY_PATTERN.test(value);
}

export function isValidTransactionHash(value: unknown): value is string {
  return typeof value === "string" && HASH_PATTERN.test(value);
}
