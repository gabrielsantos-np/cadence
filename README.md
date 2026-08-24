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

> **Status:** working end to end. The analyst writes its own SQL, runs it against
> Postgres, and composes the answer from what came back. Conversations persist.
> You need an OpenRouter API key — see Quick start.

---

## Quick start

Everything runs in Docker. The analyst needs a model, so add a key first:

```sh
cp .env.example .env     # add OPENROUTER_API_KEY
docker compose up -d --build
```

Without a key the app still runs and serves stored conversations — new questions
return a clear error rather than failing silently.

**Choosing a model.** The composer's picker sets the model for that question and
defaults to Opus 5; the list lives in `apps/web/lib/models.ts`. `OPENROUTER_MODEL`
sets the server-side default for requests that don't name one. The API accepts
only ids from that list, so a client cannot forward an arbitrary model string to
the provider.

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
cp .env.example apps/web/.env.local   # then add your OPENROUTER_API_KEY
docker compose up -d db               # the analyst queries this
pnpm dev                              # http://localhost:3000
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

**The receipt.** A collapsible `Worked for … · N steps` pill, counting up live
while the run is in flight. Expand it and each step opens to show what actually
ran — the SQL the model wrote, its measured duration, the columns and rows it
returned, or the notes it searched. Nothing is asserted without a visible source,
because every figure in the answer came from one of those results.

The pill reports wall-clock time. Per-step durations are the query times, which
are milliseconds — almost all of a run is model latency between tool calls, so
the two are worth reading separately when something feels slow.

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

## How it works

```
  question
     │
     ▼
  /api/chat ── tool loop ──▶ run_sql(source, sql) ──▶ Postgres  (analyst_ro)
     │                  └──▶ search_documents(…)  ──▶ research notes
     │                            (repeat until the model has enough)
     ▼
  compose ──▶ typed AnswerBlock[] ──▶ streamed to the UI as NDJSON
     │
     ▼
  persisted to app.conversation / app.message
```

Two model calls per question: a **tool loop** that gathers evidence, then a
**composition pass** that shapes it into answer blocks. Splitting them keeps the
gathering step focused on what to query next, rather than also deciding layout.

### Security: the boundary is in the database

The analyst writes its own SQL, so the limits are enforced by Postgres rather
than by string inspection. `analyst_ro` can `SELECT` market data and nothing
else — verified behaviour, not intent:

| Attempt | Result |
|---|---|
| `SELECT` on market tables | ✅ allowed |
| `DELETE FROM monthly_subscribers` | ❌ `cannot execute DELETE in a read-only transaction` |
| `CREATE TABLE x(i int)` | ❌ `cannot execute CREATE TABLE in a read-only transaction` |
| `SELECT FROM app.conversation` | ❌ `permission denied for schema app` |

That last row matters: a prompt-injected query cannot read chat history. The
validator in `lib/server/db.ts` (single statement, `SELECT`/`WITH` only) is
defence in depth, not the guarantee. Queries also carry a 15-second statement
timeout at the role level.

### Adding a data source

Sources live in `apps/web/lib/server/sources/`. Adding one is two steps: write a
module exporting a `SqlSource` or `DocumentSource`, then list it in
`sources/index.ts`. Tool schemas, the source enum the model chooses from, and
the schema context in the system prompt are all derived from that array.

Each SQL source brings its own connection and its own read-only role, and each
supplies a **curated** schema description — the traps and caveats, not an
`information_schema` dump. That curation is what separates a correct answer from
a confident wrong one.

Sources are separate databases, so a query cannot join across them; the model is
told to reconcile cross-source evidence in its reasoning and to say when it has.
At three or more SQL sources, add a routing call before the main loop so the
prompt stops carrying every schema on every request — below three it costs more
than it saves.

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
  web/
    app/
      api/chat/          streams the analyst run as NDJSON
      api/conversations/ lists and loads stored conversations
    components/
      trace/             the receipt — SQL, search and note disclosures
      answer/            metric grid, callout, finding card, charts
    lib/
      server/
        analyst.ts       the two-pass loop: gather with tools, then compose
        sources/         the data-source registry
        conversations.ts persistence
        db.ts            pooling and the read-only guard
        llm.ts           OpenRouter client
      types.ts           the AnswerBlock vocabulary
      models.ts          models the composer offers
  docs/                  untouched create-turbo starter, not part of the product
packages/
  ui/                    shared shadcn/ui primitives + the Tailwind v4 theme
  eslint-config/         shared flat ESLint configs
  typescript-config/     shared tsconfig bases
data/                    the dataset, plus the app schema and read-only role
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
