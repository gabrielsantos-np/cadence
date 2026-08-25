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

/**
 * "Tue, 2:25pm" — the sidebar's timestamp style.
 *
 * The API sends ISO-8601; rendering it for a human happens here because only
 * the browser knows the viewer's locale and timezone. Callers should set
 * suppressHydrationWarning, since the server renders this in its own timezone.
 */
export function formatStamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const day = date.toLocaleDateString("en-US", { weekday: "short" });
  const time = date
    .toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
    .toLowerCase()
    .replace(" ", "");
  return `${day}, ${time}`;
}
