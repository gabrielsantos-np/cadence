/** "5m 17s" / "42s" — the shape used in the engine's work summary. */
export function formatDuration(ms: number): string {
  const total = Math.round(ms / 1000);
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;
}

export function formatRowCount(n: number): string {
  return `${n.toLocaleString("en-US")} ${n === 1 ? "row" : "rows"}`;
}

/** Compact $M axis ticks: 12000 -> "12,000". */
export function formatMillions(value: number): string {
  return value.toLocaleString("en-US");
}
