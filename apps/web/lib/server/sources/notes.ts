import "server-only";
import type { DocumentSource } from "./types";
import { RESEARCH_NOTES } from "./notes-data";

/** Naive term-overlap ranking. The corpus is six notes — anything more is overkill. */
function rank(query: string) {
  const terms = query
    .toLowerCase()
    .split(/\W+/)
    .filter((t) => t.length > 3);

  const scored = RESEARCH_NOTES.map((note) => {
    const haystack = `${note.title} ${note.body}`.toLowerCase();
    return {
      note,
      score: terms.reduce((n, t) => n + (haystack.includes(t) ? 1 : 0), 0),
    };
  })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  // An empty result is worse than a broad one — fall back to the coverage notes,
  // which are the ones most often relevant when a query finds nothing.
  return scored.length ? scored.map((s) => s.note) : RESEARCH_NOTES.slice(0, 2);
}

export const notesSource: DocumentSource = {
  id: "notes",
  kind: "documents",
  name: "Research notes",
  description:
    "Provider methodology and coverage notes explaining how the market data was collected, what each source does and does not measure, and why certain figures cannot be compared or decomposed.",
  search: async (query) =>
    rank(query).map((n) => ({
      title: n.title,
      source: n.source,
      reference: n.reference,
      snippet: n.body,
    })),
};
