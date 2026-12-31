/** Formats an ISO timestamp as a stable UTC clock for ledger-style metadata. */
export function formatUtcClock(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "unknown time";
  }
  const pad = (part: number) => part.toString().padStart(2, "0");
  return `${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}:${pad(
    date.getUTCSeconds(),
  )} UTC`;
}

/** Formats a decimal block number string with thousands separators. */
export function formatBlockNumber(decimal: string): string {
  if (!/^\d+$/.test(decimal)) {
    return decimal;
  }
  return decimal.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/** Shortens a 0x hash for inline display while keeping both ends visible. */
export function shortHash(hash: string): string {
  if (hash.length <= 18) {
    return hash;
  }
  return `${hash.slice(0, 10)}…${hash.slice(-6)}`;
}
