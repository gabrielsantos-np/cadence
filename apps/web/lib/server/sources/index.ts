import "server-only";
import type { DataSource, DocumentSource, SqlSource } from "./types";
import { marketSource } from "./market";
import { notesSource } from "./notes";

export type { DataSource, DocumentSource, SqlSource, SqlOutcome } from "./types";

/**
 * Every source the analyst can reach.
 *
 * Adding one is a two-step change: write a module exporting a `SqlSource` or
 * `DocumentSource`, then add it here. The tool schemas, the source enums the
 * model picks from, and the schema context in the system prompt are all derived
 * from this array — nothing else needs editing.
 *
 * When this reaches three or more SQL sources, add a routing step before the
 * main loop (one cheap model call: "which sources can answer this?") so the
 * prompt does not carry every schema on every request. Below three, the routing
 * call costs more than it saves.
 */
export const SOURCES: DataSource[] = [marketSource, notesSource];

export const sqlSources = (): SqlSource[] =>
  SOURCES.filter((s): s is SqlSource => s.kind === "sql");

export const documentSources = (): DocumentSource[] =>
  SOURCES.filter((s): s is DocumentSource => s.kind === "documents");

export function findSqlSource(id: string): SqlSource {
  const source = sqlSources().find((s) => s.id === id);
  if (!source) {
    throw new Error(
      `Unknown SQL source "${id}". Available: ${sqlSources().map((s) => s.id).join(", ")}.`,
    );
  }
  return source;
}

export function findDocumentSource(id: string): DocumentSource {
  const source = documentSources().find((s) => s.id === id);
  if (!source) {
    throw new Error(
      `Unknown document source "${id}". Available: ${documentSources().map((s) => s.id).join(", ")}.`,
    );
  }
  return source;
}

/** The source catalogue and every SQL schema, assembled for the system prompt. */
export function buildSourceContext(): string {
  const catalogue = SOURCES.map(
    (s) => `- ${s.id} (${s.kind}) — ${s.name}. ${s.description}`,
  ).join("\n");

  const schemas = sqlSources()
    .map((s) => `## Source \`${s.id}\` — ${s.name}\n\n${s.schemaContext}`)
    .join("\n\n");

  return `# Available sources\n\n${catalogue}\n\n${schemas}`;
}
