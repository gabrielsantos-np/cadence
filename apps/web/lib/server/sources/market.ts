import "server-only";
import { Pool } from "pg";
import { runReadOnlyQuery } from "../db";
import type { SqlSource } from "./types";
import { MARKET_SCHEMA_CONTEXT } from "./market-schema";

declare global {
  var __cadenceMarketPool: Pool | undefined;
}

function pool(): Pool {
  return (globalThis.__cadenceMarketPool ??= new Pool({
    connectionString: (() => {
      const url = process.env.ANALYST_DATABASE_URL;
      if (!url) {
        throw new Error(
          "ANALYST_DATABASE_URL is not set. Copy .env.example to .env, or run the stack with docker compose.",
        );
      }
      return url;
    })(),
    max: 4,
    idleTimeoutMillis: 30_000,
    statement_timeout: 15_000,
  }));
}

/**
 * The synthetic streaming-market dataset.
 *
 * Connects as `analyst_ro`, a role Postgres restricts to SELECT on the market
 * tables. The privilege boundary lives in the database because the analyst
 * writes its own SQL — see data/app_schema.sql.
 */
export const marketSource: SqlSource = {
  id: "market",
  kind: "sql",
  name: "Market dataset",
  description:
    "The US streaming-subscription market: services, genres, monthly subscribers, genre engagement, retention cohorts, annual revenue, and market events, Jan 2024 - Jun 2026.",
  traceLabel: "Queried market dataset",
  schemaContext: MARKET_SCHEMA_CONTEXT,
  query: (sql) => runReadOnlyQuery(pool(), sql),
};
