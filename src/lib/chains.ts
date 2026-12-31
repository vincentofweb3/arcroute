export type TransferMode = "fast" | "standard";

export type SourceId =
  | "base-sepolia"
  | "ethereum-sepolia"
  | "arbitrum-sepolia"
  | "op-sepolia";

export interface SourceChain {
  id: SourceId;
  name: string;
  shortName: string;
  chainId: number;
  domain: number;
  usdcAddress: `0x${string}`;
  explorerBase: string;
  family: string;
  fastWindow: string;
  fastShort: string;
  standardWindow: string;
  standardShort: string;
  fastBlocks: number;
  standardBlocks: string;
}

export const ARC_TESTNET = {
  id: "arc-testnet",
  name: "Arc Testnet",
  chainId: 5042002,
  domain: 26,
  rpcUrl: "https://rpc.testnet.arc.io",
  explorerBase: "https://explorer.testnet.arc.io",
  usdcAddress: "0x3600000000000000000000000000000000000000",
  nativeDecimals: 18,
  erc20Decimals: 6,
} as const;

/**
 * Source testnets chosen from Circle's CCTP supported-blockchains table.
 * Domain IDs are Circle-issued and identical on mainnet and testnet.
 * Timing labels are Circle's published source-chain-family averages; they are
 * reference framing, not a guarantee for testnet attestations.
 */
export const SOURCE_CHAINS: readonly SourceChain[] = [
  {
    id: "base-sepolia",
    name: "Base Sepolia",
    shortName: "Base Sepolia",
    chainId: 84532,
    domain: 6,
    usdcAddress: "0x036CbD53842c5426634e7929541eC2318f3dCF7e",
    explorerBase: "https://base-sepolia.blockscout.com",
    family: "Base",
    fastWindow: "about 8 seconds",
    fastShort: "~8 s",
    standardWindow: "about 15–19 minutes",
    standardShort: "~15–19 min",
    fastBlocks: 1,
    standardBlocks: "~65 ETH blocks",
  },
  {
    id: "ethereum-sepolia",
    name: "Ethereum Sepolia",
    shortName: "Ethereum Sepolia",
    chainId: 11155111,
    domain: 0,
    usdcAddress: "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238",
    explorerBase: "https://sepolia.etherscan.io",
    family: "Ethereum",
    fastWindow: "about 20 seconds",
    fastShort: "~20 s",
    standardWindow: "about 15–19 minutes",
    standardShort: "~15–19 min",
    fastBlocks: 2,
    standardBlocks: "~65",
  },
  {
    id: "arbitrum-sepolia",
    name: "Arbitrum Sepolia",
    shortName: "Arbitrum Sepolia",
    chainId: 421614,
    domain: 3,
    usdcAddress: "0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d",
    explorerBase: "https://sepolia.arbiscan.io",
    family: "Arbitrum",
    fastWindow: "about 8 seconds",
    fastShort: "~8 s",
    standardWindow: "about 15–19 minutes",
    standardShort: "~15–19 min",
    fastBlocks: 1,
    standardBlocks: "~65 ETH blocks",
  },
  {
    id: "op-sepolia",
    name: "OP Sepolia",
    shortName: "OP Sepolia",
    chainId: 11155420,
    domain: 2,
    usdcAddress: "0x5fd84259d66Cd46123540766Be93DFE6D43130D7",
    explorerBase: "https://sepolia-optimism.etherscan.io",
    family: "Optimism",
    fastWindow: "about 8 seconds",
    fastShort: "~8 s",
    standardWindow: "about 15–19 minutes",
    standardShort: "~15–19 min",
    fastBlocks: 1,
    standardBlocks: "~65 ETH blocks",
  },
] as const;

export const DEFAULT_SOURCE_ID: SourceId = "base-sepolia";

/** Domains the tracker checks for a source transaction hash. */
export const TRACKED_SOURCE_DOMAINS: readonly number[] = SOURCE_CHAINS.map(
  (chain) => chain.domain,
);

export const SOURCE_BY_ID: Record<SourceId, SourceChain> = Object.fromEntries(
  SOURCE_CHAINS.map((chain) => [chain.id, chain]),
) as Record<SourceId, SourceChain>;

export function getSourceChain(id: string): SourceChain | undefined {
  return (SOURCE_BY_ID as Record<string, SourceChain | undefined>)[id];
}

export function getSourceByDomain(domain: number): SourceChain | undefined {
  return SOURCE_CHAINS.find((chain) => chain.domain === domain);
}

export function explorerTxUrl(explorerBase: string, hash: string): string {
  return `${explorerBase.replace(/\/$/, "")}/tx/${hash}`;
}

/**
 * A single, clearly labelled sample: a real public testnet burn that Iris had
 * attested and Arc had minted when this build was researched. Selecting it
 * still performs a live lookup; no result is cached in the application.
 */
export const SAMPLE_TRANSFER = {
  label: "Sample tx",
  description: "Real Base Sepolia → Arc Testnet transfer of 0.03 USDC.",
  type: "tx" as const,
  hash: "0x09ee1383a51180ab18d9dbddf65116daa38688c42d072b67dbc6e98c9c1711e9",
  sourceTxHash:
    "0x09ee1383a51180ab18d9dbddf65116daa38688c42d072b67dbc6e98c9c1711e9",
  mintTxHash:
    "0x32564a208228083e9b36098c726c84a55eee48301b41c88e65cd6476e8b471e9",
  sourceId: "base-sepolia" as SourceId,
} as const;

export const SOURCE_LINKS = {
  supportedBlockchains:
    "https://developers.circle.com/crosschain-transfers/supported-blockchains",
  cctpOverview: "https://developers.circle.com/cctp",
  finality:
    "https://developers.circle.com/cctp/concepts/finality-and-block-confirmations",
  fees: "https://developers.circle.com/cctp/concepts/fees",
  feeHowTo: "https://developers.circle.com/cctp/howtos/get-transfer-fee",
  feeApi:
    "https://developers.circle.com/api-reference/cctp/all/get-burn-usdc-fees",
  messagesApi:
    "https://developers.circle.com/api-reference/cctp/all/get-messages-v2",
  attestationApi:
    "https://developers.circle.com/api-reference/cctp/all/get-attestation",
  usdcAddresses:
    "https://developers.circle.com/stablecoins/usdc-contract-addresses",
  arcConnect: "https://docs.arc.io/arc/references/connect-to-arc",
  arcEvmDifferences: "https://docs.arc.io/arc/references/evm-differences",
  arcGas: "https://docs.arc.io/arc/references/gas-and-fees",
} as const;
