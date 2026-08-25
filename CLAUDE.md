# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

Package manager is **pnpm 9** (enforced via `packageManager`). Turborepo orchestrates all tasks.

```sh
pnpm install
pnpm dev                  # http://localhost:3000
pnpm build
pnpm lint                 # eslint, --max-warnings 0
pnpm check-types          # tsc --noEmit
pnpm format               # prettier
```

Scope to one workspace with a filter: `pnpm exec turbo dev --filter=web`.

**The backend must be running or this app shows nothing.** It lives in a separate
repo — start it first:

```sh
cd ../cadence-backend && docker compose up -d && make dev   # FastAPI on :8000
```

**There is no test framework configured.** No runner, config, or test files exist —
adding one means choosing and wiring it up, plus a `test` task in `turbo.json`.

## What this repo is

The **frontend only** for Cadence, an AI market analyst. The analyst, the
database, the dataset and the model credential all live in `cadence-backend`
(Python/FastAPI). This repo renders answers and traces; it holds no database
connection and no provider key.

- `apps/web` — the Cadence UI. `app/` has **no route handlers**; all data comes
  over HTTP from the backend.
- `apps/docs` — untouched `create-turbo` starter, not part of the product.
- `packages/ui` — shared shadcn/ui primitives + the Tailwind v4 theme.
- `packages/eslint-config`, `packages/typescript-config` — shared configs.

### Configuration

One variable: `NEXT_PUBLIC_API_BASE_URL`. Because it is `NEXT_PUBLIC_`, Next.js
inlines it into the client bundle at build time — changing it in a container
requires a rebuild, not a restart.

Do **not** reintroduce `DATABASE_URL`, `ANALYST_DATABASE_URL`, or an LLM API key
here. If a task seems to need one, the work belongs in the backend.

### Talking to the backend

`lib/api.ts` resolves the base URL. `apiUrl()` is for the browser;
`serverApiUrl()` is for Server Components, which cannot fetch a relative URL.

`lib/stream.ts` reads the chat stream and understands **both** newline-delimited
JSON and Server-Sent Events. The dual support is what allowed the backend to move
from TypeScript to Python without touching the components; the Python service
uses SSE. Don't collapse it to one format without checking what the backend
actually emits.

Server Components fetch the app's own API rather than importing data functions —
that indirection is what makes the backend relocatable, so keep it.

## The cross-repo contract

Three things must agree with `cadence-backend`, and **nothing enforces them at
build time**:

1. **`AnswerBlock` shapes** (`apps/web/lib/types.ts`). The backend's prompt
   defines them in prose; `components/answer/` implements them. A new block type
   needs a change in both repos, or the backend emits something that renders as
   nothing — `message.tsx`'s switch has no `default`, so an unknown block type
   fails silently.
2. **Chart colour tokens and accent keys.** The backend emits
   `var(--color-chart-1)` and `navy`/`green`/`violet`/`blue`/`amber`/`gray`;
   those are defined in `packages/ui/src/globals.css` and mapped in
   `components/answer/finding-card.tsx`.
3. **Stream event names** — `conversation`, `step`, `answer`, `error`, `done` —
   and the endpoint shapes: `GET /api/conversations`,
   `GET /api/conversations/{id}` (path param, not `?id=`), `POST /api/chat`.

## UI conventions

shadcn/ui primitives live in `packages/ui/src/components/ui/` and are shared by
every app — add them there, not per-app. The theme, including the chart palette,
is `packages/ui/src/globals.css`.

The chart palette was validated for colourblind separation and contrast rather
than chosen by eye; the first attempt failed badly (two adjacent series at ΔE 1.5
under deuteranopia). Distinct identities use a two-hue categorical pair; ordered
levels of one measure use a single-hue sequential ramp. Don't substitute
unvalidated colours.

Two layout traps already paid for:

- Never put `m-0` on a chart `<figure>`. Tailwind preflight already zeroes it, and
  an explicit `m-0` out-cascades the parent's `space-y-*`, silently collapsing the
  gap between stacked charts to zero.
- Line charts need top margin, or a `ReferenceLine` label clips at the plot edge.

The trace pill reports **wall-clock** time from the backend. Per-step durations
are query times — milliseconds — so summing them reported "0s" through a
thirty-second run. Keep the two distinct.

## Config inheritance

TypeScript: `packages/typescript-config/base.json` sets the strict baseline
(`strict`, `noUncheckedIndexedAccess`, ES2022). Apps extend `nextjs.json`;
`@repo/ui` extends `react-library.json`. Change options in the shared bases.

ESLint: flat config only. Apps use `nextJsConfig` from
`@repo/eslint-config/next-js`; `@repo/ui` uses `react-internal`.

Note the interaction: `eslint-plugin-only-warn` downgrades every rule to a
warning, but `lint` runs with `--max-warnings 0`. Violations still fail the task —
the plugin only changes how they're reported.
