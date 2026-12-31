export const USDC_DECIMALS = 6;
export const MICRO_PER_USDC = 1_000_000n;
export const MAX_AMOUNT_MICRO = 1_000_000_000_000n; // 1,000,000 USDC
export const DEFAULT_AMOUNT_INPUT = "100";

export type AmountParseResult =
  | { ok: true; micro: bigint }
  | { ok: false; error: string };

const NUMBER_PATTERN = /^(?:\d+(?:\.\d*)?|\.\d+)$/;
const NEGATIVE_PATTERN = /^-(?:\d+(?:\.\d*)?|\.\d+)$/;

/**
 * Parses a human-entered USDC amount into 6-decimal micro-units.
 * Accepts only plain decimal notation (no commas, symbols, or exponents) so
 * the error message can name the exact fix.
 */
export function parseUsdcAmount(raw: string): AmountParseResult {
  const value = raw.trim();

  if (value === "") {
    return { ok: false, error: "Enter an amount to plan." };
  }

  if (NEGATIVE_PATTERN.test(value)) {
    return { ok: false, error: "Amount must be greater than 0." };
  }

  if (!NUMBER_PATTERN.test(value)) {
    return {
      ok: false,
      error: "Use digits and a decimal point only — no commas, symbols, or spaces.",
    };
  }

  const [wholePart = "0", fractionPart = ""] = value.split(".");
  if (fractionPart.length > USDC_DECIMALS) {
    return {
      ok: false,
      error: "USDC uses 6 decimal places. Remove the extra digits.",
    };
  }

  const whole = wholePart === "" ? 0n : BigInt(wholePart);
  const fraction = fractionPart.padEnd(USDC_DECIMALS, "0");
  const micro = whole * MICRO_PER_USDC + BigInt(fraction === "" ? "0" : fraction);

  if (micro === 0n) {
    return { ok: false, error: "Amount must be greater than 0." };
  }

  if (micro > MAX_AMOUNT_MICRO) {
    return {
      ok: false,
      error: "Enter 1,000,000 USDC or less for this planner.",
    };
  }

  return { ok: true, micro };
}

/**
 * Converts a basis-point rate to millionths of a basis point so fractional
 * rates such as 0.325 bps (returned by Iris) are preserved exactly.
 */
export function bpsToMicroBps(bps: number): bigint {
  if (!Number.isFinite(bps) || bps < 0) {
    throw new RangeError("Fee rate must be a finite, non-negative number.");
  }
  return BigInt(Math.round(bps * 1_000_000));
}

export interface RouteEstimate {
  amountMicro: bigint;
  feeMicro: bigint;
  receiveMicro: bigint;
  appliedBps: number;
}

/**
 * Applies an Iris basis-point rate to a 6-decimal USDC amount.
 * fee = ceil(amount × bps / 10,000), computed in integer micro-units.
 * Rounding up by at most one micro-USDC keeps the estimate conservative and
 * matches the observed 1-subunit fee on a 0.03 USDC Fast transfer.
 */
export function computeRouteEstimate(
  amountMicro: bigint,
  bps: number,
): RouteEstimate {
  if (amountMicro < 0n) {
    throw new RangeError("Amount cannot be negative.");
  }

  const microBps = bpsToMicroBps(bps);
  const denominator = 10_000n * 1_000_000n;
  const rawFee = amountMicro * microBps;
  let feeMicro =
    rawFee === 0n ? 0n : (rawFee + denominator - 1n) / denominator;

  if (feeMicro > amountMicro) {
    feeMicro = amountMicro;
  }

  return {
    amountMicro,
    feeMicro,
    receiveMicro: amountMicro - feeMicro,
    appliedBps: bps,
  };
}

/** Formats micro-USDC using ledger grouping and 2–6 decimal places. */
export function formatUsdcMicro(micro: bigint): string {
  const negative = micro < 0n;
  const absolute = negative ? -micro : micro;
  const whole = absolute / MICRO_PER_USDC;
  const fractionRaw = (absolute % MICRO_PER_USDC).toString().padStart(6, "0");
  let fraction = fractionRaw.replace(/0+$/, "");
  if (fraction.length < 2) {
    fraction = fraction.padEnd(2, "0");
  }
  const grouped = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${negative ? "-" : ""}${grouped}.${fraction}`;
}

/** Formats a whole USDC integer with grouping (for balances/caps). */
export function formatInteger(value: bigint): string {
  return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/** Formats a basis-point rate without trailing zeros (e.g. 0.325). */
export function formatBps(bps: number): string {
  return Number(bps.toFixed(6)).toString();
}

/** Formats a basis-point rate as a percentage (e.g. 0.325 bps → 0.00325%). */
export function formatBpsPercent(bps: number): string {
  const percent = bps / 100;
  return `${Number(percent.toFixed(8)).toString()}%`;
}

/** Estimates the receive-side amount after the protocol fee. */
export function estimateReceive(
  amountMicro: bigint,
  mode: "fast" | "standard",
  fastBps: number | null,
  standardBps: number,
): RouteEstimate | null {
  const bps = mode === "fast" ? fastBps : standardBps;
  if (bps === null) {
    return null;
  }
  return computeRouteEstimate(amountMicro, bps);
}
