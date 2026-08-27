# Cadence — frontend

The web interface for **Cadence**, an AI market analyst that shows its work.

Ask a question about a streaming-subscription market and the answer arrives with
its receipt attached: elapsed time, step count, the SQL the analyst wrote, and
the rows that came back. Answers are built from typed blocks — metric tiles,
findings, charts, callouts — rather than paragraphs of prose.

This repo is **the frontend only**. The analyst, the database and the dataset
live in [`cadence-backend`](https://github.com/gabrielsantos-np/cadence-backend).

---

## Quick start

Start the backend first — this app is useless without it:

```sh
cd ../cadence-backend
docker compose up -d          # Postgres + Adminer
make dev                      # FastAPI on :8000
```

Then the frontend:

```sh
pnpm install
cp .env.example apps/web/.env.local
pnpm dev                      # http://localhost:3000
```

Requires Node 18+ and pnpm 9.

| Command            | Does                       |
| ------------------ | -------------------------- |
| `pnpm dev`         | Run with hot reload        |
| `pnpm build`       | Production build           |
| `pnpm lint`        | ESLint, `--max-warnings 0` |
| `pnpm check-types` | `tsc --noEmit`             |
| `pnpm format`      | Prettier                   |

There is no test framework configured yet.

### Configuration

One variable, `NEXT_PUBLIC_API_BASE_URL`, pointing at the backend. Note it is a
`NEXT_PUBLIC_` var: Next.js inlines it into the client bundle at build time, so
changing it in a container needs a rebuild, not just a restart.

No database URL, no model API key. The frontend never talks to Postgres and
never holds a provider credential — those belong to the backend, and keeping
them out of here is the point of the split.

---

## What this repo owns

**Rendering the answer.** The block vocabulary in `apps/web/lib/types.ts` is the
contract: the backend emits `AnswerBlock[]`, and `components/answer/` decides how
each variant looks. Adding a block type means changing both repos.

**Rendering the receipt.** `components/trace/` turns each step into a disclosure —
SQL with its result table, document searches, notes. The pill counts up live
while a run is in flight.

**Talking to whichever backend is configured.** `lib/api.ts` resolves the base
URL; `lib/stream.ts` reads the chat stream. The reader understands both
newline-delimited JSON and Server-Sent Events, which is what let the backend move
from TypeScript to Python without the components noticing.

### How an answer is built

| Block                    | Carries                                                                    |
| ------------------------ | -------------------------------------------------------------------------- |
| `metrics`                | Four headline figures                                                      |
| `finding`                | A claim, its evidence, a confidence score, and a **so what**               |
| `callout`                | An assumption to confirm, or a caveat that changes how to read the numbers |
| `lineChart` / `barChart` | Recharts plots with crosshair tooltips and a legend                        |
| `bottomLine`             | The single sentence a reader would quote                                   |

Findings can be marked `setAside` — rendered muted, with the reason. A rejected
hypothesis stays visible instead of quietly disappearing, which is usually the
more useful signal.

---

## Layout

```
apps/
  web/
    app/                   Next.js App Router (no route handlers — see cadence-backend)
    components/
      trace/               the receipt — SQL, search and note disclosures
      answer/              metric grid, callout, finding card, charts
    lib/
      api.ts               resolves the backend base URL
      stream.ts            reads the chat stream (NDJSON and SSE)
      types.ts             the AnswerBlock vocabulary — the wire contract
      models.ts            models the composer offers
packages/
  ui/                      shared shadcn/ui primitives + the Tailwind v4 theme
  eslint-config/           shared flat ESLint configs
  typescript-config/       shared tsconfig bases
```

Built with Next.js 16, React 19, Tailwind v4, shadcn/ui and Recharts, in a
Turborepo workspace on pnpm.

### Conventions

Shared UI primitives live in `packages/ui/src/components/ui/` — add them there,
not per-app. The theme, including the chart palette, is
`packages/ui/src/globals.css`.

The chart palette was **validated** for colourblind separation and contrast
rather than chosen by eye; the first attempt failed badly (two adjacent series at
ΔE 1.5 under deuteranopia — indistinguishable). Distinct identities use a
two-hue categorical pair; ordered levels of one measure use a single-hue
sequential ramp. Don't substitute unvalidated colours.

Two layout traps already paid for:

- Never put `m-0` on a chart `<figure>`. Tailwind preflight already zeroes it, and
  an explicit `m-0` out-cascades the parent's `space-y-*`, silently collapsing the
  gap between stacked charts to zero.
- Line charts need top margin, or a `ReferenceLine` label clips.

### The cross-repo contract

Three things must agree between this repo and the backend, and nothing enforces
them at build time:

1. **`AnswerBlock` shapes** — the backend's prompt defines them in prose; the
   components here implement them. A new block type needs both sides.
2. **The chart colour tokens and accent keys** the backend emits
   (`var(--color-chart-1)`, `navy`/`green`/`violet`/…) are defined in
   `packages/ui/src/globals.css` and mapped in `components/answer/finding-card.tsx`.
3. **The stream event names** — `conversation`, `step`, `answer`, `error`, `done`.

When one changes, change both.
