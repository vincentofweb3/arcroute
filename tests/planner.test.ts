import { describe, expect, it } from "vitest";
import {
  MAX_AMOUNT_MICRO,
  bpsToMicroBps,
  computeRouteEstimate,
  estimateReceive,
  formatBps,
  formatBpsPercent,
  formatUsdcMicro,
  parseUsdcAmount,
} from "@/lib/planner";

describe("parseUsdcAmount", () => {
  it.each([
    ["100", 100_000_000n],
    ["0.03", 30_000n],
    [" 12.345678 ", 12_345_678n],
    [".5", 500_000n],
    ["1.", 1_000_000n],
    ["0001.50", 1_500_000n],
    ["0.000001", 1n],
    ["1000000", MAX_AMOUNT_MICRO],
  ])("parses %s into micro-USDC", (input, expected) => {
    const result = parseUsdcAmount(input);
    expect(result).toEqual({ ok: true, micro: expected });
  });

  it.each([
    ["", /Enter an amount/],
    ["   ", /Enter an amount/],
    ["0", /greater than 0/],
    ["0.000000", /greater than 0/],
    ["-1", /greater than 0/],
    ["-0.5", /greater than 0/],
    ["1,000", /digits and a decimal point/],
    ["$5", /digits and a decimal point/],
    ["1e3", /digits and a decimal point/],
    ["abc", /digits and a decimal point/],
    ["1 000", /digits and a decimal point/],
    ["0.0000001", /6 decimal places/],
    ["1.1234567", /6 decimal places/],
    ["1000000.000001", /1,000,000 USDC or less/],
    ["9999999", /1,000,000 USDC or less/],
  ])("rejects %j with an actionable message", (input, pattern) => {
    const result = parseUsdcAmount(input);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatch(pattern);
    }
  });
});

describe("computeRouteEstimate", () => {
  it("converts fractional basis points without losing 0.325", () => {
    expect(bpsToMicroBps(0.325)).toBe(325_000n);
    expect(bpsToMicroBps(0.25)).toBe(250_000n);
    expect(bpsToMicroBps(0)).toBe(0n);
  });

  it("computes the Base → Arc 0.325 bps Fast fee on 100 USDC", () => {
    const estimate = computeRouteEstimate(100_000_000n, 0.325);
    expect(estimate.feeMicro).toBe(3_250n);
    expect(estimate.receiveMicro).toBe(99_996_750n);
    expect(formatUsdcMicro(estimate.feeMicro)).toBe("0.00325");
    expect(formatUsdcMicro(estimate.receiveMicro)).toBe("99.99675");
    expect(estimate.feeMicro + estimate.receiveMicro).toBe(estimate.amountMicro);
  });

  it("computes the Ethereum Sepolia 0.25 bps Fast fee", () => {
    const estimate = computeRouteEstimate(100_000_000n, 0.25);
    expect(estimate.feeMicro).toBe(2_500n);
    expect(estimate.receiveMicro).toBe(99_997_500n);
    expect(formatUsdcMicro(estimate.receiveMicro)).toBe("99.9975");
  });

  it("rounds fractional micro-fees up and matches the observed 0.03 USDC sample", () => {
    // 30,000 micro-USDC × 0.325 bps = 0.975 micro-USDC → 1 micro-USDC.
    const estimate = computeRouteEstimate(30_000n, 0.325);
    expect(estimate.feeMicro).toBe(1n);
    expect(estimate.receiveMicro).toBe(29_999n);
  });

  it("charges no protocol fee at 0 bps", () => {
    const estimate = computeRouteEstimate(250_000_000n, 0);
    expect(estimate.feeMicro).toBe(0n);
    expect(estimate.receiveMicro).toBe(250_000_000n);
  });

  it("caps the fee at the transfer amount for dust transfers", () => {
    const estimate = computeRouteEstimate(1n, 0.325);
    expect(estimate.feeMicro).toBe(1n);
    expect(estimate.receiveMicro).toBe(0n);
  });

  it("stays exact for the planner maximum", () => {
    const estimate = computeRouteEstimate(MAX_AMOUNT_MICRO, 0.325);
    expect(estimate.feeMicro).toBe(32_500_000n);
    expect(estimate.receiveMicro).toBe(999_967_500_000n);
    expect(formatUsdcMicro(estimate.feeMicro)).toBe("32.50");
    expect(formatUsdcMicro(estimate.receiveMicro)).toBe("999,967.50");
  });

  it("keeps fee + receive equal to amount across a spread of values", () => {
    for (const amount of [1n, 7n, 999n, 30_000n, 1_234_567n, 100_000_000n]) {
      for (const bps of [0, 0.25, 0.325, 1, 12.5]) {
        const estimate = computeRouteEstimate(amount, bps);
        expect(estimate.feeMicro).toBeGreaterThanOrEqual(0n);
        expect(estimate.feeMicro).toBeLessThanOrEqual(amount);
        expect(estimate.feeMicro + estimate.receiveMicro).toBe(amount);
      }
    }
  });

  it("rejects invalid rates and amounts", () => {
    expect(() => bpsToMicroBps(Number.NaN)).toThrow(RangeError);
    expect(() => bpsToMicroBps(-1)).toThrow(RangeError);
    expect(() => computeRouteEstimate(-1n, 0.325)).toThrow(RangeError);
  });
});

describe("estimateReceive", () => {
  it("uses Fast rate only in Fast mode", () => {
    expect(estimateReceive(100_000_000n, "fast", 0.325, 0)?.feeMicro).toBe(3_250n);
    expect(estimateReceive(100_000_000n, "standard", 0.325, 0)?.feeMicro).toBe(0n);
    expect(estimateReceive(100_000_000n, "standard", null, 0)?.feeMicro).toBe(0n);
  });

  it("returns null in Fast mode when no live rate is available", () => {
    expect(estimateReceive(100_000_000n, "fast", null, 0)).toBeNull();
  });
});

describe("formatting helpers", () => {
  it("formats micro-USDC with grouping and 2–6 decimals", () => {
    expect(formatUsdcMicro(0n)).toBe("0.00");
    expect(formatUsdcMicro(1n)).toBe("0.000001");
    expect(formatUsdcMicro(3_250n)).toBe("0.00325");
    expect(formatUsdcMicro(100_000_000n)).toBe("100.00");
    expect(formatUsdcMicro(99_996_750n)).toBe("99.99675");
    expect(formatUsdcMicro(1_234_567_890_123n)).toBe("1,234,567.890123");
    expect(formatUsdcMicro(-3_250n)).toBe("-0.00325");
  });

  it("formats bps values and percentages without trailing zeros", () => {
    expect(formatBps(0.325)).toBe("0.325");
    expect(formatBps(0.25)).toBe("0.25");
    expect(formatBps(1)).toBe("1");
    expect(formatBps(0)).toBe("0");
    expect(formatBpsPercent(0.325)).toBe("0.00325%");
    expect(formatBpsPercent(1)).toBe("0.01%");
    expect(formatBpsPercent(0)).toBe("0%");
  });
});
