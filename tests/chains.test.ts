import { describe, expect, it } from "vitest";
import {
  ARC_TESTNET,
  DEFAULT_SOURCE_ID,
  SAMPLE_TRANSFER,
  SOURCE_CHAINS,
  TRACKED_SOURCE_DOMAINS,
  explorerTxUrl,
  getSourceByDomain,
  getSourceChain,
} from "@/lib/chains";
import { isValidHash } from "@/lib/validation";

describe("chain and domain registry", () => {
  it("contains four source testnets with unique domains and verified USDC addresses", () => {
    expect(SOURCE_CHAINS).toHaveLength(4);
    expect(SOURCE_CHAINS.map((chain) => chain.id)).toEqual([
      "base-sepolia",
      "ethereum-sepolia",
      "arbitrum-sepolia",
      "op-sepolia",
    ]);
    expect(SOURCE_CHAINS.map((chain) => chain.domain)).toEqual([6, 0, 3, 2]);
    expect(new Set(SOURCE_CHAINS.map((chain) => chain.domain)).size).toBe(4);
    expect(SOURCE_CHAINS.map((chain) => chain.chainId)).toEqual([
      84532, 11155111, 421614, 11155420,
    ]);

    expect(getSourceChain("base-sepolia")?.usdcAddress).toBe(
      "0x036CbD53842c5426634e7929541eC2318f3dCF7e",
    );
    expect(getSourceChain("ethereum-sepolia")?.usdcAddress).toBe(
      "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238",
    );
    expect(getSourceChain("arbitrum-sepolia")?.usdcAddress).toBe(
      "0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d",
    );
    expect(getSourceChain("op-sepolia")?.usdcAddress).toBe(
      "0x5fd84259d66Cd46123540766Be93DFE6D43130D7",
    );
  });

  it("maps CCTP domains and rejects unknown source ids", () => {
    expect(getSourceByDomain(6)?.id).toBe("base-sepolia");
    expect(getSourceByDomain(0)?.id).toBe("ethereum-sepolia");
    expect(getSourceByDomain(3)?.id).toBe("arbitrum-sepolia");
    expect(getSourceByDomain(2)?.id).toBe("op-sepolia");
    expect(getSourceByDomain(26)).toBeUndefined();
    expect(getSourceChain("arc-testnet")).toBeUndefined();
    expect(getSourceChain("")).toBeUndefined();
    expect(DEFAULT_SOURCE_ID).toBe("base-sepolia");
  });

  it("pins Arc Testnet metadata and destination domain", () => {
    expect(ARC_TESTNET.chainId).toBe(5042002);
    expect(ARC_TESTNET.domain).toBe(26);
    expect(ARC_TESTNET.rpcUrl).toBe("https://rpc.testnet.arc.io");
    expect(ARC_TESTNET.usdcAddress).toBe(
      "0x3600000000000000000000000000000000000000",
    );
    expect(ARC_TESTNET.nativeDecimals).toBe(18);
    expect(ARC_TESTNET.erc20Decimals).toBe(6);
    expect(TRACKED_SOURCE_DOMAINS).toEqual([6, 0, 3, 2]);
  });

  it("keeps the sample transaction well formed and linked to Base Sepolia", () => {
    expect(SAMPLE_TRANSFER.type).toBe("tx");
    expect(isValidHash(SAMPLE_TRANSFER.hash)).toBe(true);
    expect(isValidHash(SAMPLE_TRANSFER.mintTxHash)).toBe(true);
    expect(SAMPLE_TRANSFER.sourceId).toBe("base-sepolia");
    expect(
      explorerTxUrl(
        getSourceChain(SAMPLE_TRANSFER.sourceId)!.explorerBase,
        SAMPLE_TRANSFER.hash,
      ),
    ).toBe(`https://base-sepolia.blockscout.com/tx/${SAMPLE_TRANSFER.hash}`);
    expect(
      explorerTxUrl(ARC_TESTNET.explorerBase, SAMPLE_TRANSFER.mintTxHash),
    ).toBe(`https://explorer.testnet.arc.io/tx/${SAMPLE_TRANSFER.mintTxHash}`);
  });

  it("uses family-level timing labels rather than a single hardcoded wait", () => {
    const ethereum = getSourceChain("ethereum-sepolia")!;
    const base = getSourceChain("base-sepolia")!;
    expect(ethereum.fastShort).toBe("~20 s");
    expect(base.fastShort).toBe("~8 s");
    expect(ethereum.standardShort).toBe("~15–19 min");
    for (const chain of SOURCE_CHAINS) {
      expect(chain.fastWindow).toMatch(/about \d+ seconds/);
      expect(chain.standardWindow).toBe("about 15–19 minutes");
      expect(chain.explorerBase).toMatch(/^https:\/\//);
    }
  });
});
