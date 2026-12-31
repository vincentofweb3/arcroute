import { describe, expect, it } from "vitest";
import { isLookupType, normalizeHash } from "@/lib/validation";
import { formatBlockNumber, formatUtcClock, shortHash } from "@/lib/format";

const HASH = `0x${"ab".repeat(32)}`;

describe("hash and lookup validation", () => {
  it("normalizes a padded uppercase hash", () => {
    expect(normalizeHash(`  ${HASH.toUpperCase()}  `)).toEqual({
      ok: true,
      hash: HASH,
    });
  });

  it("rejects empty, unprefixed, short, long, and non-hex hashes", () => {
    const cases: Array<[string, RegExp]> = [
      ["", /Enter a transaction hash or message hash/],
      ["   ", /Enter a transaction hash or message hash/],
      [HASH.slice(2), /starts with 0x/],
      [HASH.slice(0, -2), /64 hexadecimal characters/],
      [`${HASH}00`, /64 hexadecimal characters/],
      [`0x${"zz".repeat(32)}`, /64 hexadecimal characters/],
    ];
    for (const [input, pattern] of cases) {
      const result = normalizeHash(input);
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error).toMatch(pattern);
      }
    }
  });

  it("accepts only tx and message lookup types", () => {
    expect(isLookupType("tx")).toBe(true);
    expect(isLookupType("message")).toBe(true);
    expect(isLookupType("nonce")).toBe(false);
    expect(isLookupType(null)).toBe(false);
  });
});

describe("display formatters", () => {
  it("formats UTC clock strings deterministically", () => {
    expect(formatUtcClock("2026-12-31T04:05:09.000Z")).toBe("04:05:09 UTC");
    expect(formatUtcClock("not-a-date")).toBe("unknown time");
  });

  it("groups block numbers and shortens hashes", () => {
    expect(formatBlockNumber("80155357")).toBe("80,155,357");
    expect(formatBlockNumber("12")).toBe("12");
    expect(shortHash(`0x${"1".repeat(64)}`)).toBe("0x11111111…111111");
  });
});
