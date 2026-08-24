import { FileSearch } from "lucide-react";
import type { SearchStep } from "@/lib/types";

/** Disclosure for a research-note search: the query issued and what it hit. */
export function SearchBlock({ step }: { step: SearchStep }) {
  return (
    <div className="rounded-card border border-line bg-white p-4">
      <div className="flex items-center gap-2 text-[13px]">
        <FileSearch className="size-4 text-navy-600" />
        <span className="font-semibold text-ink">Searched research notes</span>
        <span className="text-faint">·</span>
        <span className="font-mono text-muted-ink">
          {step.results.length} results
        </span>
      </div>

      <p className="mt-3 text-[11px] font-semibold uppercase tracking-wider text-faint">
        Query
      </p>
      <p className="mt-1.5 rounded-lg bg-sunken px-4 py-2.5 font-mono text-[12.5px] text-ink-soft">
        {step.query}
      </p>

      <ul className="mt-4 space-y-3">
        {step.results.map((result) => (
          <li key={result.reference} className="border-l-2 border-line pl-3">
            <p className="text-[13.5px] font-semibold text-navy-700">
              {result.title}
            </p>
            <p className="mt-0.5 text-[12px] font-medium uppercase tracking-wide text-faint">
              {result.source} · {result.reference}
            </p>
            <p className="mt-1 text-[13px] leading-relaxed text-muted-ink">
              {result.snippet}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
