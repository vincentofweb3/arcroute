export type TransferMode = "fast" | "standard";
export type LookupType = "tx" | "message";
export type AttestationStatus = "complete" | "pending";

export interface FeeTier {
  finalityThreshold: number;
  minimumFeeBps: number;
}

export interface FeesResponse {
  sourceDomain: number;
  destinationDomain: number;
  fast: FeeTier;
  standard: FeeTier;
  fetchedAt: string;
  sourceUrl: string;
}

export interface MessageHashResult {
  kind: "message";
  messageHash: string;
  status: AttestationStatus;
  rawStatus: string;
  attestationAvailable: boolean;
  attestationPreview: string | null;
  fetchedAt: string;
  sourceUrl: string;
}

export interface TxResult {
  kind: "tx";
  sourceTxHash: string;
  sourceDomain: number;
  destinationDomain: number | null;
  status: AttestationStatus;
  rawStatus: string;
  cctpVersion: number | null;
  messageCount: number;
  amountMicro: string | null;
  maxFeeMicro: string | null;
  feeExecutedMicro: string | null;
  mintRecipient: string | null;
  burnToken: string | null;
  attestationAvailable: boolean;
  attestationPreview: string | null;
  destinationMintTxHash: string | null;
  forwardState: string | null;
  delayReason: string | null;
  fetchedAt: string;
  sourceUrl: string;
}

export type AttestationResult = TxResult | MessageHashResult;

export interface ArcNetworkResponse {
  network: string;
  chainId: number;
  chainIdHex: string;
  blockNumber: string;
  blockNumberHex: string;
  fetchedAt: string;
  rpcUrl: string;
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
  };
}
