import "server-only";
import type { SearchResult } from "../../types";

export interface SqlOutcome {
  columns: string[];
  rows: string[][];
  rowCount: number;
  truncated: boolean;
  durationMs: number;
}

interface BaseSource {
  /** Stable identifier the model uses to address this source. */
  id: string;
  /** Human-readable name, shown in the trace. */
  name: string;
  /** One or two sentences telling the model what lives here and when to reach for it. */
  description: string;
}

/** A relational source the analyst queries with SQL. */
export interface SqlSource extends BaseSource {
  kind: "sql";
  /**
   * Schema description injected into the system prompt. Include the traps and
   * gotchas — an introspected table list is exactly what omits them, and those
   * omissions are what produce confident wrong answers.
   */
  schemaContext: string;
  /** Label shown on the trace row, e.g. "Queried market dataset". */
  traceLabel: string;
  query(sql: string): Promise<SqlOutcome>;
}

/** A document source the analyst searches with free text. */
export interface DocumentSource extends BaseSource {
  kind: "documents";
  search(query: string): Promise<SearchResult[]>;
}

export type DataSource = SqlSource | DocumentSource;
