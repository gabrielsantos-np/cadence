/**
 * Models the composer can select, as OpenRouter identifiers.
 *
 * The picker is not decorative — the chosen id is sent with the question and
 * used for that run. The backend keeps its own allowlist and rejects anything
 * not on it, so this list is a UI affordance rather than a security boundary.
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

