# Cadence

**An AI market analyst that shows its work.**

Cadence answers questions about a streaming-subscription market and, for every
answer, exposes exactly how it got there: elapsed time, step count, the SQL it
wrote, the rows that came back, and the research notes it searched. Answers are
built from typed blocks — metric tiles, findings, charts, callouts — rather than
paragraphs of prose.

The whole market is synthetic. Ten invented services, six genres, 30 months of
data, and a set of analytical traps deliberately planted to test whether an
analyst reasons carefully or just sounds confident.

> **Status:** the UI is complete and runs against a fixed demo conversation in
> `apps/web/lib/data.ts`. The figures shown there are real values lifted from the
> dataset, but **the app does not query Postgres yet** — connecting the analyst
> to live SQL is the next piece of work.

---

## Quick start

Everything runs in Docker:

```sh
docker compose up -d --build
```

| Service | URL | Credentials |
|---|---|---|
| **Cadence** | http://localhost:3000 | — |
| **Adminer** (browse the data) | http://localhost:8080 | server `db`, user/pass `postgres`, database `market` |
| **Postgres** | `localhost:5432` | `postgres` / `postgres`, database `market` |

Postgres loads `data/schema.sql` and `data/seed_data.sql` automatically the first
time its volume is created.

```sh
docker compose logs -f web   # tail app logs
docker compose down          # stop
docker compose down -v       # stop and wipe the DB so the dataset reloads
```

### Local development

For hot reload, run the app directly and leave the database in Docker:

```sh
pnpm install
docker compose up -d db      # optional — the UI does not query it yet
pnpm dev                     # http://localhost:3000
```

Requires Node 18+ and pnpm 9. Stop the container first if it is holding port 3000.

| Command | Does |
|---|---|
| `pnpm dev` | Run the app with hot reload |
| `pnpm build` | Production build of every workspace |
| `pnpm lint` | ESLint, `--max-warnings 0` |
| `pnpm check-types` | `tsc --noEmit` across the workspace |
| `pnpm format` | Prettier |

Scope any task to one workspace with a filter: `pnpm exec turbo dev --filter=web`.

There is no test framework configured yet.

---

## How an answer is built

Every engine response has two halves.

**The receipt.** A collapsible `Worked for 2m 28s · 9 steps` pill. Expand it and
each step opens to show what actually ran — the generated SQL, the columns and
rows returned, or the research notes searched. Nothing is asserted without a
visible source.

**The answer.** A list of typed blocks (`AnswerBlock` in `apps/web/lib/types.ts`),
never free prose:

| Block | Carries |
|---|---|
| `metrics` | Four headline figures |
| `finding` | A claim, its evidence, a confidence score, and a **so what** |
| `callout` | An assumption to confirm, or a caveat that changes how to read the numbers |
| `lineChart` / `barChart` | Recharts plots with crosshair tooltips and a legend |
| `bottomLine` | The single sentence a reader would quote |

Findings can be marked `setAside` — rendered muted, with the reason. A rejected
hypothesis stays visible instead of quietly disappearing, which is usually the
more useful signal.

---

## The dataset

`data/` holds three files that load into any Postgres 15+ (verified on 16):

| File | Contents |
|---|---|
| `schema.sql` | Tables, constraints, and 8 analytical views |
| `seed_data.sql` | 1,524 rows across every table |
| `data_dictionary.md` | Per-table reference, caveats, storylines, acceptance questions |

Everything is fictional — no real company, service or franchise appears anywhere.
Consistency is enforced by construction and verified by query: subscriber
arithmetic balances on all 277 rows that have a predecessor, genre shares sum to
exactly 100 across 269 service-months, and subscription revenue tracks average
subscribers × price × months within 15%.

### The traps

The dataset exists to test whether an analyst **refuses correctly**, not just
whether it answers. Three hazards are deliberate:

**1. Three grains that must never be conflated.** Subscribers are service-grain.
`genre_engagement` is *attribution* — a subscriber who watches three genres
appears in three rows, so `engaged_subscribers` does not sum to a subscriber
count. Revenue is annual-only, and FY2026 is a half year.

**2. Bundled revenue.** Tidepool and Harborlight share a parent that reports
their subscription revenue as one combined figure. Both rows carry the *same*
value with `is_bundled = TRUE`. Summing them double-counts, and it inflates
Harborlight's revenue-per-subscriber into a wrong market-leading number — the
correct answer to "who earns most per subscriber?" is Grovehouse, and getting
there requires noticing the flag.

**3. Documented gaps.** An empty result may mean *not measured* rather than *no
activity* — check `known_data_gaps`. Subscriber overlap between services is not
modelled at all, so questions about it must be refused, not estimated.

Five storylines are buried in the numbers for an analyst to discover — a
challenger climbing from 8th to 3rd, an incumbent whose retention never recovers
from two price rises, a launch that overtakes an incumbent niche player in nine
months, a genre shrinking 25% until its most-exposed service exits, and a small
service quietly earning the most per subscriber. `data_dictionary.md` lists the
evidence for each.

---

## Layout

```
apps/
  web/                   the Cadence UI
    app/                 Next.js App Router
    components/
      trace/             the receipt — SQL, search and note disclosures
      answer/            metric grid, callout, finding card, charts
    lib/                 types, demo conversation, formatting
  docs/                  untouched create-turbo starter, not part of the product
packages/
  ui/                    shared shadcn/ui primitives + the Tailwind v4 theme
  eslint-config/         shared flat ESLint configs
  typescript-config/     shared tsconfig bases
data/                    the synthetic dataset
```

Built with Next.js 16, React 19, Tailwind v4, shadcn/ui and Recharts, in a
Turborepo workspace on pnpm.

### Conventions

Shared UI primitives live in `packages/ui/src/components/ui/` and are used by
every app — add them there, not per-app. The theme, including the chart palette,
is `packages/ui/src/globals.css`.

The chart palette was **validated** for colourblind separation and contrast
rather than chosen by eye; the first attempt failed badly (two adjacent series at
ΔE 1.5 under deuteranopia — indistinguishable). Distinct identities use a
two-hue categorical pair; ordered levels of one measure use a single-hue
sequential ramp. Don't substitute unvalidated colours.

Two layout traps already paid for, both in `CLAUDE.md`:

- Never put `m-0` on a chart `<figure>`. Tailwind preflight already zeroes it, and
  an explicit `m-0` out-cascades the parent's `space-y-*`, silently collapsing the
  gap between stacked charts to zero.
- Line charts need top margin, or a `ReferenceLine` label clips at the plot edge.

---

## License

Private, unlicensed.
