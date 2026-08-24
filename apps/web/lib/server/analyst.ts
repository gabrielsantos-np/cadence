import "server-only";
import type OpenAI from "openai";
import { llm, MODEL, extractJson } from "./llm";
import {
  buildSourceContext,
  documentSources,
  findDocumentSource,
  findSqlSource,
  sqlSources,
} from "./sources";
import type { AnswerBlock, TraceStep } from "../types";

/** Hard ceiling on tool round-trips, so a confused model cannot loop forever. */
const MAX_TURNS = 14;

export type AnalystEvent =
  | { type: "step"; step: TraceStep }
  | { type: "answer"; blocks: AnswerBlock[] }
  | { type: "error"; message: string };

/** Tool schemas are derived from the registry, so a new source needs no edits here. */
function buildTools(): OpenAI.Chat.Completions.ChatCompletionTool[] {
  const sqlIds = sqlSources().map((s) => s.id);
  const docIds = documentSources().map((s) => s.id);
  const tools: OpenAI.Chat.Completions.ChatCompletionTool[] = [];

  if (sqlIds.length > 0) {
    tools.push({
      type: "function",
      function: {
        name: "run_sql",
        description:
          "Run one read-only SQL query against a source. SELECT and WITH only; a single statement. Returns columns, rows and the row count. Each source is a separate database — a query cannot join across sources.",
        parameters: {
          type: "object",
          properties: {
            source: {
              type: "string",
              enum: sqlIds,
              description: "Which source to query.",
            },
            purpose: {
              type: "string",
              description:
                "One short sentence, written for the user, describing what this query is for. Shown in the trace. E.g. 'Pulling cancellations around each price rise'.",
            },
            sql: { type: "string", description: "The SQL to execute." },
          },
          required: ["source", "purpose", "sql"],
        },
      },
    });
  }

  if (docIds.length > 0) {
    tools.push({
      type: "function",
      function: {
        name: "search_documents",
        description:
          "Search a document source. Use when a result looks surprising, or when the question touches measurement coverage, methodology or documented gaps.",
        parameters: {
          type: "object",
          properties: {
            source: {
              type: "string",
              enum: docIds,
              description: "Which document source to search.",
            },
            query: { type: "string", description: "What to look for." },
          },
          required: ["source", "query"],
        },
      },
    });
  }

  return tools;
}

/**
 * The system prompt, assembled from the registry so a new source is described
 * to the model without editing this function.
 */
function buildSystemPrompt(): string {
  const multiSource = sqlSources().length > 1;
  return `
You are Cadence, a market analyst. You answer by querying data sources and showing your work.

${buildSourceContext()}

# How to work

Query a source with the run_sql tool, naming the source each time. Take as many queries as
the question needs — typically three to eight. Start by orienting yourself (what entity,
what period), then pull the specific evidence, then check anything that could invalidate it.

Use search_documents to consult methodology and coverage notes when a result looks
surprising, or when the question touches what was and was not measured.

Rules that matter:
- Every figure in your answer must come from a query you actually ran. Never estimate,
  interpolate, or recall a number.
- Respect the traps documented for each source. If a question's answer depends on a figure
  the source says cannot be decomposed, handle that explicitly rather than dividing it up.
- If the data cannot answer the question — an unknown entity, an unmodelled relationship, a
  documented gap — say so plainly and explain why. A clear refusal is a correct answer. Do
  not substitute a proxy metric and present it as the answer.
- Prefer views over raw tables where one fits.
- Keep each query focused. One question per query makes the trace readable.${
    multiSource
      ? `
- Sources are separate databases. A single query cannot join across them. To combine
  evidence from two sources, query each one and reconcile the results in your reasoning —
  and say so in the answer, because a cross-source comparison is an inference, not a join.`
      : ""
  }

When you have enough evidence, stop calling tools and reply with a one-paragraph summary.
A separate step will turn your findings into the final structured answer.
`.trim();
}

const ANSWER_SCHEMA = `
Reply with ONLY a JSON array of blocks. No prose, no code fence. Block shapes:

{"type":"text","text":"..."}                       Opening paragraph. **bold** allowed.
{"type":"metrics","items":[{"label":"...","value":"...","note":"...","trend":"up|down|flat"}]}
                                                    Exactly 4 items. value is short, e.g. "5.15%".
{"type":"callout","tone":"assumption|warning","eyebrow":"SHORT HEADING","text":"..."}
{"type":"finding","finding":{"kicker":"SHORT LABEL","context":"Service · period","headline":"...",
   "body":"...","soWhat":"...","confidenceLabel":"Strong evidence|Moderate evidence|Set aside",
   "confidenceScore":0-10,"accent":"navy|green|violet|blue|amber|gray","setAside":false}}
{"type":"lineChart","chart":{"title":"...","subtitle":"...","xKey":"x","xLabel":"...","yLabel":"...",
   "unit":"%","series":[{"key":"a","label":"...","color":"var(--color-chart-1)"}],
   "points":[{"x":"2024-01","a":2.6}],"marker":{"x":"2024-05","label":"..."}}}
{"type":"barChart","chart":{"title":"...","subtitle":"...","xKey":"x","yLabel":"...","unit":"%",
   "series":[{"key":"a","label":"...","color":"var(--color-seq-1)"}],"points":[{"x":"Lumora+","a":5.15}]}}
{"type":"bottomLine","text":"**Bottom line:** ..."}

Colours, in order: categorical series use var(--color-chart-1) then var(--color-chart-2)
then var(--color-chart-3). Ordered levels of ONE measure (e.g. retention at 1/3/6 months)
use var(--color-seq-1), var(--color-seq-2), var(--color-seq-3). Never use raw hex.
`.trim();

const COMPOSE_PROMPT = `
Turn the evidence you gathered into the final answer.

Structure: open with a short text block stating the finding. Then a metrics block of four
headline figures. Then one finding block per distinct piece of evidence. Add charts where a
trend or comparison carries the point — every chart's points must come from query results
you actually have. Add a callout for any assumption or caveat that changes how the numbers
should be read. Close with a bottomLine.

Requirements:
- Every number must come from a query result above. If you did not query it, do not state it.
- Include a "Set aside" finding (setAside true, accent gray, omit soWhat) when you tested and
  rejected an explanation. Rejected hypotheses are useful.
- If the dataset could not answer the question, say so: a text block explaining why, a warning
  callout naming the gap, and a bottomLine. Do not invent a proxy answer, and do not emit a
  metrics block of numbers you did not measure.
- Charts are optional. Omit them rather than inventing points.

${ANSWER_SCHEMA}
`.trim();

/** Runs the analyst, yielding trace steps as they complete and the answer at the end. */
export async function* runAnalyst(
  question: string,
  priorTurns: Array<{ role: "user" | "assistant"; content: string }> = [],
  modelOverride?: string,
): AsyncGenerator<AnalystEvent> {
  const client = llm();
  const model = modelOverride ?? MODEL;
  const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
    { role: "system", content: buildSystemPrompt() },
    ...priorTurns,
    { role: "user", content: question },
  ];

  const steps: TraceStep[] = [];
  let stepNo = 0;

  for (let turn = 0; turn < MAX_TURNS; turn++) {
    const completion = await client.chat.completions.create({
      model,
      messages,
      tools: buildTools(),
      max_tokens: 4096,
    });

    const choice = completion.choices[0];
    if (!choice) {
      yield { type: "error", message: "The model returned no response." };
      return;
    }
    const message = choice.message;
    messages.push(message);

    const calls = message.tool_calls ?? [];
    if (calls.length === 0) break;

    for (const call of calls) {
      if (call.type !== "function") continue;
      const started = Date.now();
      let args: Record<string, string> = {};
      try {
        args = JSON.parse(call.function.arguments || "{}");
      } catch {
        messages.push({
          role: "tool",
          tool_call_id: call.id,
          content: "Could not parse your arguments as JSON. Try again.",
        });
        continue;
      }

      if (call.function.name === "run_sql") {
        const sql = (args.sql ?? "").trim();
        const purpose = args.purpose ?? "Queried a source";
        try {
          const source = findSqlSource(args.source ?? "");
          const outcome = await source.query(sql);
          const step: TraceStep = {
            id: `s${++stepNo}`,
            kind: "sql",
            label: purpose,
            durationMs: outcome.durationMs,
            source: source.traceLabel,
            sql,
            columns: outcome.columns,
            rows: outcome.rows,
            rowCount: outcome.rowCount,
          };
          steps.push(step);
          yield { type: "step", step };
          messages.push({
            role: "tool",
            tool_call_id: call.id,
            content: JSON.stringify({
              columns: outcome.columns,
              rows: outcome.rows,
              row_count: outcome.rowCount,
              truncated: outcome.truncated,
            }),
          });
        } catch (error) {
          // Errors go back to the model, not to the user — a failed query is a
          // normal part of the loop and the model usually repairs it.
          const detail = error instanceof Error ? error.message : String(error);
          const step: TraceStep = {
            id: `s${++stepNo}`,
            kind: "note",
            label: `${purpose} — query failed, retrying`,
            durationMs: Date.now() - started,
            detail: detail.slice(0, 400),
          };
          steps.push(step);
          yield { type: "step", step };
          messages.push({
            role: "tool",
            tool_call_id: call.id,
            content: `Query failed: ${detail}. Fix the SQL and try again.`,
          });
        }
      } else if (call.function.name === "search_documents") {
        const query = args.query ?? "";
        const source = findDocumentSource(args.source ?? "");
        const results = await source.search(query);
        const step: TraceStep = {
          id: `s${++stepNo}`,
          kind: "search",
          label: `Checking ${source.name.toLowerCase()}: "${query}"`,
          durationMs: Date.now() - started,
          query,
          results,
        };
        steps.push(step);
        yield { type: "step", step };
        messages.push({
          role: "tool",
          tool_call_id: call.id,
          content: JSON.stringify(results),
        });
      } else {
        messages.push({
          role: "tool",
          tool_call_id: call.id,
          content: `Unknown tool: ${call.function.name}`,
        });
      }
    }
  }

  // Composition pass. Separate from the gathering loop so the model can focus on
  // shaping the answer without also deciding what to query next.
  const composeStarted = Date.now();
  try {
    const composed = await client.chat.completions.create({
      model,
      messages: [...messages, { role: "user", content: COMPOSE_PROMPT }],
      max_tokens: 8192,
      response_format: { type: "json_object" },
    });
    const raw = composed.choices[0]?.message?.content ?? "";
    const parsed = extractJson<AnswerBlock[] | { blocks: AnswerBlock[] }>(raw);
    const blocks = Array.isArray(parsed) ? parsed : parsed.blocks;
    if (!Array.isArray(blocks) || blocks.length === 0) {
      throw new Error("Model returned no answer blocks.");
    }

    const note: TraceStep = {
      id: `s${++stepNo}`,
      kind: "note",
      label: "Composed the answer",
      durationMs: Date.now() - composeStarted,
      detail: `Turned ${steps.filter((s) => s.kind === "sql").length} query results into ${blocks.length} answer blocks.`,
    };
    yield { type: "step", step: note };
    yield { type: "answer", blocks };
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    yield { type: "error", message: `Could not compose an answer: ${detail}` };
  }
}

/** Names a conversation from its opening question. Falls back to a truncation. */
export async function titleFor(question: string): Promise<string> {
  const fallback =
    question.length > 52 ? `${question.slice(0, 52).trimEnd()}…` : question;
  try {
    const completion = await llm().chat.completions.create({
      model: MODEL,
      max_tokens: 32,
      messages: [
        {
          role: "system",
          content:
            "Write a 3-7 word title for this analyst question. Noun phrase, no quotes, no trailing period.",
        },
        { role: "user", content: question },
      ],
    });
    const title = completion.choices[0]?.message?.content?.trim();
    return title ? title.replace(/^["']|["']$/g, "").slice(0, 80) : fallback;
  } catch {
    return fallback;
  }
}
