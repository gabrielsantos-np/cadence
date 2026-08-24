/**
 * Models the composer can select, as OpenRouter identifiers.
 *
 * The picker is not decorative — the chosen id is sent with the question and
 * used for that run. `OPENROUTER_MODEL` sets the server-side default for
 * requests that don't name one.
 */
export interface ModelOption {
  id: string;
  label: string;
  hint: string;
}

export const MODEL_OPTIONS: ModelOption[] = [
  {
    id: "anthropic/claude-opus-5",
    label: "Opus 5",
    hint: "Best reasoning — the default",
  },
  {
    id: "anthropic/claude-sonnet-5",
    label: "Sonnet 5",
    hint: "Faster, near-Opus quality",
  },
  {
    id: "anthropic/claude-haiku-4.5",
    label: "Haiku 4.5",
    hint: "Fastest, for simple lookups",
  },
];

export const DEFAULT_MODEL = MODEL_OPTIONS[0]!;

/** Only ids in the list above may reach the API. */
export function isKnownModel(id: string): boolean {
  return MODEL_OPTIONS.some((m) => m.id === id);
}
