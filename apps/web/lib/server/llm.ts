import "server-only";
import OpenAI from "openai";

/**
 * OpenRouter, via its OpenAI-compatible surface.
 *
 * The model is still Claude (`anthropic/claude-opus-5` by default), but routed
 * through OpenRouter's chat-completions shape — so adaptive thinking and the
 * effort parameter are not available here, and tool calls use the
 * function-calling schema rather than Anthropic's native tool_use blocks.
 */

declare global {
  var __cadenceLlm: OpenAI | undefined;
}

export const MODEL = process.env.OPENROUTER_MODEL || "anthropic/claude-opus-5";

export function llm(): OpenAI {
  if (!process.env.OPENROUTER_API_KEY) {
    throw new Error(
      "OPENROUTER_API_KEY is not set. Copy .env.example to .env and add your key.",
    );
  }
  return (globalThis.__cadenceLlm ??= new OpenAI({
    apiKey: process.env.OPENROUTER_API_KEY,
    baseURL: "https://openrouter.ai/api/v1",
    defaultHeaders: {
      "HTTP-Referer": "http://localhost:3000",
      "X-Title": "Cadence",
    },
    maxRetries: 2,
    timeout: 120_000,
  }));
}

/**
 * Pulls JSON out of a model response.
 *
 * Not every model served through OpenRouter honours `response_format`, and some
 * wrap the payload in prose or a fenced block. Parsing defensively here is
 * cheaper than a repair round-trip.
 */
export function extractJson<T>(raw: string): T {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
  const candidate = (fenced?.[1] ?? raw).trim();

  try {
    return JSON.parse(candidate) as T;
  } catch {
    // Fall through to the widest-braces heuristic below.
  }

  const first = candidate.search(/[[{]/);
  const lastBrace = candidate.lastIndexOf("}");
  const lastBracket = candidate.lastIndexOf("]");
  const last = Math.max(lastBrace, lastBracket);
  if (first === -1 || last <= first) {
    throw new Error("Model returned no JSON.");
  }
  return JSON.parse(candidate.slice(first, last + 1)) as T;
}
