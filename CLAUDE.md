# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

Package manager is **pnpm 9** (enforced via `packageManager`). Turborepo orchestrates all tasks.

```sh
pnpm install              # install all workspaces
pnpm dev                  # run web (:3000) and docs (:3001) concurrently
pnpm build                # build all apps/packages
pnpm lint                 # eslint across all workspaces, --max-warnings 0
pnpm check-types          # next typegen + tsc --noEmit across all workspaces
pnpm format               # prettier --write on **/*.{ts,tsx,md}
```

Scope a task to one workspace with a Turbo filter (`web`, `docs`, `@repo/ui`):

```sh
pnpm exec turbo dev --filter=web
pnpm exec turbo build --filter=docs
pnpm exec turbo check-types --filter=@repo/ui
```

Run the stack (Postgres loads `data/*.sql` automatically on first boot):

```sh
cp .env.example apps/web/.env.local   # add OPENROUTER_API_KEY
docker compose up -d db               # or `up -d` for the whole stack
pnpm dev
```

Loading the dataset by hand instead — order matters, schema first:

```sh
psql -d market -v ON_ERROR_STOP=1 -f data/schema.sql
psql -d market -v ON_ERROR_STOP=1 -f data/seed_data.sql
psql -d market -v ON_ERROR_STOP=1 -f data/app_schema.sql
```

**There is no test framework configured.** No test runner, config, or test files exist yet — adding one requires choosing and wiring it up (and adding a `test` task to `turbo.json`).

## Architecture

Turborepo monorepo; workspaces are `apps/*` and `packages/*` (`pnpm-workspace.yaml`).

- `apps/web` — Next.js 16 App Router app, port 3000
- `apps/docs` — Next.js 16 App Router app, port 3001
- `packages/ui` (`@repo/ui`) — shared React component library
- `packages/eslint-config` (`@repo/eslint-config`) — shared flat ESLint configs
- `packages/typescript-config` (`@repo/typescript-config`) — shared tsconfig bases

Internal packages are referenced as `workspace:*` and are `private`, never published.

### `@repo/ui` is unbundled source

There is no build step for `@repo/ui`. Its `exports` map is `"./*": "./src/*.tsx"`, so each component file is imported directly by path and transpiled by the consuming Next.js app:

```ts
import { Button } from "@repo/ui/button";   // -> packages/ui/src/button.tsx
```

Adding a component means adding `packages/ui/src/<name>.tsx` — no barrel file or export list to update. A component using hooks or browser APIs needs its own `"use client"` directive, since it is compiled inside the app's Server Component graph (see `src/button.tsx`).

`packages/ui/package.json` has a `generate:component` script (`turbo gen react-component`), but no `turbo/generators` config exists in the repo, so it will fail until a generator is added.

### Config inheritance

TypeScript: `packages/typescript-config/base.json` sets the strict baseline (`strict`, `noUncheckedIndexedAccess`, ES2022, NodeNext). `nextjs.json` and `react-library.json` extend it. Apps extend `nextjs.json`; `@repo/ui` extends `react-library.json`. Change compiler options in the shared bases, not per-workspace, unless the override is genuinely app-specific.

ESLint: flat config only. `base.js` is the shared root (js recommended, typescript-eslint, prettier, `turbo/no-undeclared-env-vars`, and `eslint-plugin-only-warn`). Apps use `nextJsConfig` from `@repo/eslint-config/next-js`; `@repo/ui` uses `config` from `@repo/eslint-config/react-internal`.

Note the interaction: `eslint-plugin-only-warn` downgrades every rule to a warning, but all `lint` scripts run with `--max-warnings 0`. So violations still fail the lint task — the plugin only changes how they are reported.

### Turbo task graph

`turbo.json` defines `build`, `lint`, `check-types` (each `dependsOn: ["^build"]`-style topological ordering) and `dev` (`cache: false`, `persistent: true`). `build` includes `.env*` in its cache inputs, so env changes invalidate the cache. New tasks must be registered in `turbo.json` to run through the root scripts.

## What this repo is

**Cadence** — an AI market analyst prototype for a fictional streaming-subscription
market. Two halves:

- **`apps/web`** — the Cadence chat UI (port 3000). The analyst writes its own SQL,
  runs it, and composes the answer from the results. Every answer shows its work:
  measured durations, the SQL, and the rows returned. Answers are typed blocks, not
  prose — see `AnswerBlock` in `apps/web/lib/types.ts`.

  Server code lives in `apps/web/lib/server/`:
  `analyst.ts` (the two-pass loop: gather with tools, then compose),
  `sources/` (the data-source registry),
  `conversations.ts` (persistence),
  `db.ts` (pooling + the read-only guard),
  `llm.ts` (OpenRouter, OpenAI-compatible).
  Routes: `app/api/chat` streams NDJSON; `app/api/conversations` lists and loads.
- **`data/`** — a fully synthetic Postgres dataset (`schema.sql`, `seed_data.sql`,
  `data_dictionary.md`) covering ten invented services over Jan 2024 – Jun 2026.
  Verified to load on Postgres 15+.

`apps/docs` is still the untouched `create-turbo` starter page and is not part of the
product.

### Working with the dataset

Read `data/data_dictionary.md` before writing queries — it lists expected answers for
a set of acceptance questions. Three traps are deliberate:

1. **Three grains that must never be conflated.** Subscribers are service-grain;
   `genre_engagement` is attribution (a subscriber watching three genres appears in
   three rows, so `engaged_subscribers` does *not* sum to subscriber counts); revenue
   is annual-only, and FY2026 is a half year.
2. **The bundled-revenue trap.** Tidepool and Harborlight share a parent that reports
   subscription revenue as one combined figure; both rows carry the same value with
   `is_bundled = TRUE`. Summing them double-counts, and it inflates Harborlight's
   revenue-per-subscriber into a wrong market-leading number.
3. **Documented gaps.** An empty result may mean "not measured", not "no activity" —
   check `known_data_gaps`. Subscriber overlap is not modelled anywhere.

### The analyst

Two model calls per question: a tool loop that gathers evidence, then a composition
pass that shapes it into blocks. Keep them separate — merging them makes the
gathering step worse at deciding what to query next.

**The security boundary is Postgres, not the app.** The analyst writes its own SQL,
so `analyst_ro` is granted `SELECT` on market data and nothing else: writes and DDL
fail as read-only violations, `app.*` is `permission denied` (a prompt-injected query
cannot read chat history), and a 15s statement timeout applies at the role level. The
validator in `db.ts` is defence in depth — never the only check. Do not hand the
analyst a connection with wider privileges to "make a query work"; fix the query.

**Adding a source** is two steps: a module in `lib/server/sources/` exporting a
`SqlSource` or `DocumentSource`, then a line in `sources/index.ts`. Tool schemas, the
source enum, and the prompt's schema context all derive from that array. Each SQL
source supplies a *curated* schema description including its traps — an
`information_schema` dump omits exactly the things that cause wrong answers. At three
or more SQL sources, add a routing call before the loop; below three it costs more
than it saves. Sources cannot be joined in SQL.

**Failures must still persist.** A model or network error is caught around the
analyst loop so the engine turn is written either way — letting it escape leaves a
conversation with a user message and no reply.

### UI conventions

shadcn/ui primitives live in `packages/ui/src/components/ui/` and are shared, not
per-app. The Tailwind v4 theme — brand ramp, accents, and the chart palette — is in
`packages/ui/src/globals.css`.

The chart palette there was validated for colorblind separation and contrast; do not
substitute unvalidated colours. Charts use Recharts. Two gotchas already paid for:

- Do **not** put `m-0` on a chart `<figure>`. Tailwind preflight already zeroes it,
  and an explicit `m-0` out-cascades the parent's `space-y-*`, collapsing the gap
  between stacked charts to zero.
- Give line charts enough top margin for a `ReferenceLine` label, or it clips.
