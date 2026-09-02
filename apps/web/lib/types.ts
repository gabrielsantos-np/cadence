/* ---------------------------------------------------------------------------
 * Engine trace — what the analyst did on its way to an answer.
 * ------------------------------------------------------------------------- */

export type TraceStep = SqlStep | SearchStep | NoteStep;

/** A text-to-SQL call against the market dataset. */
export interface SqlStep {
  id: string;
  kind: "sql";
  /** Summary shown on the collapsed row. */
  label: string;
  durationMs: number;
  /** Where the query ran, e.g. "Queried market dataset". */
  source: string;
  sql: string;
  columns: string[];
  rows: string[][];
  /** Total rows matched — may exceed `rows.length` when the preview truncates. */
  rowCount: number;
}

/** A search across indexed research notes and provider documentation. */
export interface SearchStep {
  id: string;
  kind: "search";
  label: string;
  durationMs: number;
  query: string;
  /** Which document source answered — "Market research corpus" or the curated
   *  notes. Absent on traces from before the field existed. */
  source?: string;
  results: SearchResult[];
}

export interface SearchResult {
  title: string;
  source: string;
  reference: string;
  snippet: string;
}

/** Non-retrieval work: charting, reconciling, checking documented gaps. */
export interface NoteStep {
  id: string;
  kind: "note";
  label: string;
  /** What this step was. Composing the answer and retrying a failed call are
   *  both "not a query and not a search" but mean opposite things. */
  outcome?: "composed" | "retry";
  durationMs: number;
  detail: string;
}

/* ---------------------------------------------------------------------------
 * Answer composition.
 * ------------------------------------------------------------------------- */

export type AnswerBlock =
  | { type: "text"; text: string }
  | { type: "metrics"; items: Metric[] }
  | { type: "callout"; tone: CalloutTone; eyebrow: string; text: string }
  | { type: "finding"; finding: Finding }
  | { type: "lineChart"; chart: LineChartSpec }
  | { type: "barChart"; chart: BarChartSpec }
  | { type: "bottomLine"; text: string };

export type CalloutTone = "assumption" | "warning";

export interface Metric {
  label: string;
  value: string;
  note: string;
  /** Optional direction hint for the value colour. */
  trend?: "up" | "down" | "flat";
}

/** Accent ramp used for a finding card's rail and its chart series. */
export type Accent = "navy" | "green" | "violet" | "blue" | "amber" | "gray";

export interface Finding {
  /** e.g. "Price rise 1" */
  kicker: string;
  /** e.g. "Lumora+ · May 2024" */
  context: string;
  headline: string;
  body: string;
  /** What this changes about the decision — omitted on set-aside cards. */
  soWhat?: string;
  confidenceLabel: string;
  /** Out of 10. */
  confidenceScore: number;
  accent: Accent;
  /** Considered but excluded; renders muted with a "Set aside" chip. */
  setAside?: boolean;
}

export interface ChartSeries {
  key: string;
  label: string;
  color: string;
  /** Renders dashed — used for projected rather than observed series. */
  dashed?: boolean;
}

export interface LineChartSpec {
  title: string;
  subtitle?: string;
  xKey: string;
  xLabel: string;
  yLabel: string;
  /** Appended to tooltip values, e.g. "%" or "M". */
  unit?: string;
  series: ChartSeries[];
  /** Missing keys break the line, which is how gaps are shown honestly. */
  points: Array<Record<string, string | number | null>>;
  marker?: { x: string | number; label: string };
}

export interface BarChartSpec {
  title: string;
  subtitle?: string;
  xKey: string;
  yLabel: string;
  unit?: string;
  series: ChartSeries[];
  points: Array<Record<string, string | number | null>>;
}

/* ---------------------------------------------------------------------------
 * Conversation shell.
 * ------------------------------------------------------------------------- */

export interface UserMessage {
  id: string;
  role: "user";
  text: string;
}

export interface EngineMessage {
  id: string;
  role: "engine";
  status: "running" | "done";
  steps: TraceStep[];
  /** How many steps are visible — drives the streaming reveal. */
  revealed: number;
  blocks: AnswerBlock[];
  /**
   * Epoch ms when this run started, set client-side on submit. Drives the live
   * counter while the answer is still streaming.
   */
  startedAt?: number;
  /**
   * Total wall-clock duration, measured server-side. Authoritative once the run
   * finishes, and what gets persisted.
   *
   * Deliberately not the sum of step durations: the queries are milliseconds,
   * and almost all the elapsed time is model latency between tool calls. Summing
   * steps reported "0s" through a thirty-second run.
   */
  elapsedMs?: number;
}

export type Message = UserMessage | EngineMessage;

export interface Conversation {
  id: string;
  title: string;
  timestamp: string;
  messages: Message[];
}

export interface HistoryEntry {
  id: string;
  title: string;
  timestamp: string;
}
