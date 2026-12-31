import { SOURCE_LINKS } from "./chains";

export const ACCESS_DATE = "31 December 2026";

export const PRIMARY_SOURCES = [
  {
    label: "Circle — Supported blockchains and domains",
    href: SOURCE_LINKS.supportedBlockchains,
    note: "CCTP domain IDs and Fast/Standard support",
  },
  {
    label: "Circle — CCTP overview",
    href: SOURCE_LINKS.cctpOverview,
    note: "burn-and-mint flow and transfer modes",
  },
  {
    label: "Circle — Finality and block confirmations",
    href: SOURCE_LINKS.finality,
    note: "Fast and Standard attestation averages",
  },
  {
    label: "Circle — CCTP fees",
    href: SOURCE_LINKS.fees,
    note: "fee rules, deduction at mint, maxFee",
  },
  {
    label: "Circle — Get the fee for your transfer",
    href: SOURCE_LINKS.feeHowTo,
    note: "fee API usage and bps formula example",
  },
  {
    label: "Circle — Get USDC transfer fees (Iris API)",
    href: SOURCE_LINKS.feeApi,
    note: "fees endpoint and finality thresholds",
  },
  {
    label: "Circle — Get messages and attestations (Iris V2 API)",
    href: SOURCE_LINKS.messagesApi,
    note: "transaction-hash lookup and message schema",
  },
  {
    label: "Circle — Get an attestation (Iris V1 API)",
    href: SOURCE_LINKS.attestationApi,
    note: "legacy message-hash status lookup",
  },
  {
    label: "Circle — USDC contract addresses",
    href: SOURCE_LINKS.usdcAddresses,
    note: "testnet and Arc USDC addresses",
  },
  {
    label: "Arc — Connect to Arc",
    href: SOURCE_LINKS.arcConnect,
    note: "chain IDs, RPC endpoints, explorers",
  },
  {
    label: "Arc — EVM differences",
    href: SOURCE_LINKS.arcEvmDifferences,
    note: "18- vs 6-decimal native USDC, finality",
  },
  {
    label: "Arc — Gas and fees",
    href: SOURCE_LINKS.arcGas,
    note: "USDC gas, base-fee bounds, design target",
  },
] as const;
