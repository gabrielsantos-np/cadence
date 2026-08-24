import { Check, Database } from "lucide-react";
import { formatRowCount } from "@/lib/format";
import type { SqlStep } from "@/lib/types";

/**
 * The text-to-SQL disclosure: the query the engine wrote, and a preview of
 * what came back. This is the audit trail for every internal-data claim.
 */
export function SqlBlock({ step }: { step: SqlStep }) {
  const truncated = step.rowCount > step.rows.length;

  return (
    <div className="rounded-card border border-line bg-white p-4">
      <div className="flex items-center gap-2 text-[13px]">
        <Database className="size-4 text-navy-600" />
        <span className="font-semibold text-ink">{step.source}</span>
        <span className="text-faint">·</span>
        <span className="font-mono text-muted-ink">
          {formatRowCount(step.rowCount)}
        </span>
        <Check className="size-3.5 text-confidence-ink" strokeWidth={2.5} />
      </div>

      <p className="mt-3 text-[11px] font-semibold uppercase tracking-wider text-faint">
        SQL
      </p>
      <pre className="scrollbar-slim mt-1.5 overflow-x-auto rounded-lg bg-sunken px-4 py-3 font-mono text-[12.5px] leading-relaxed text-ink-soft">
        <code>{step.sql}</code>
      </pre>

      <p className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-faint">
        Result · {formatRowCount(step.rowCount)}
        {truncated ? ` (showing ${step.rows.length})` : ""}
      </p>
      <div className="scrollbar-slim mt-1.5 overflow-x-auto">
        <table className="w-full min-w-max border-collapse font-mono text-[12.5px]">
          <thead>
            <tr className="border-b border-line">
              {step.columns.map((col) => (
                <th
                  key={col}
                  className="whitespace-nowrap px-3 py-2 text-left font-semibold text-ink"
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {step.rows.map((row, i) => (
              <tr key={i} className={i % 2 === 1 ? "bg-bubble/60" : undefined}>
                {row.map((cell, j) => (
                  <td
                    key={j}
                    className="whitespace-nowrap px-3 py-2 text-ink-soft"
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
