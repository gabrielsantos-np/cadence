import "server-only";
import { Pool, type QueryResult } from "pg";

/**
 * Shared database plumbing.
 *
 * `appDb` owns conversation storage and connects as the schema owner. Per-source
 * analyst pools live with their source module (see sources/), each connecting as
 * a role the database restricts to reads — the analyst writes its own SQL, so the
 * privilege boundary has to be in Postgres, not in this file.
 */

declare global {
  var __cadenceAppPool: Pool | undefined;
}

export function appDb(): Pool {
  return (globalThis.__cadenceAppPool ??= new Pool({
    connectionString: (() => {
      const url = process.env.DATABASE_URL;
      if (!url) {
        throw new Error(
          "DATABASE_URL is not set. Copy .env.example to .env, or run the stack with docker compose.",
        );
      }
      return url;
    })(),
    max: 5,
    idleTimeoutMillis: 30_000,
  }));
}

/** Rows returned to the model and rendered in the trace. */
export const ROW_LIMIT = 50;

/** Statements the analyst is never allowed to run, checked before Postgres sees them. */
const FORBIDDEN =
  /\b(insert|update|delete|drop|alter|create|truncate|grant|revoke|copy|vacuum|reindex|call|do|set|reset|listen|notify|prepare|deallocate|lock)\b/i;

/**
 * Rejects anything that is not a single read. The read-only role is the real
 * guarantee; this exists so a bad query fails with a message the model can act
 * on rather than a Postgres permission error, and so multi-statement injection
 * never reaches the driver.
 */
export function assertReadOnly(sql: string): void {
  const trimmed = sql.trim().replace(/;\s*$/, "");
  if (!trimmed) throw new Error("Empty query.");
  if (trimmed.includes(";")) {
    throw new Error("Only one statement per query. Remove the extra `;`.");
  }
  if (!/^(select|with)\b/i.test(trimmed)) {
    throw new Error("Only SELECT and WITH queries are allowed.");
  }
  if (FORBIDDEN.test(trimmed)) {
    throw new Error("This query contains a statement that is not read-only.");
  }
}

function render(value: unknown): string {
  if (value === null || value === undefined) return "NULL";
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

/** Runs one read-only query on the given pool and shapes it for model and UI. */
export async function runReadOnlyQuery(pool: Pool, sql: string) {
  assertReadOnly(sql);
  const started = Date.now();
  const client = await pool.connect();
  let result: QueryResult;
  try {
    // Explicit read-only transaction: even if the role's default is changed,
    // this statement cannot write.
    await client.query("BEGIN TRANSACTION READ ONLY");
    result = await client.query(sql);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }

  const columns = result.fields.map((f) => f.name);
  const all = result.rows.map((row) => columns.map((c) => render(row[c])));
  return {
    columns,
    rows: all.slice(0, ROW_LIMIT),
    rowCount: all.length,
    truncated: all.length > ROW_LIMIT,
    durationMs: Date.now() - started,
  };
}
