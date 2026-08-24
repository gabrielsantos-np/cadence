import { Badge } from "@repo/ui/components/ui/badge";
import { cn } from "@repo/ui/lib/utils";
import type { Accent, Finding } from "@/lib/types";

/** Left rail + kicker colour, keyed to the finding's role in the answer. */
const ACCENT: Record<Accent, { rail: string; kicker: string }> = {
  navy: { rail: "bg-accent-navy", kicker: "text-accent-navy" },
  green: { rail: "bg-accent-green", kicker: "text-confidence-ink" },
  violet: { rail: "bg-accent-violet", kicker: "text-accent-violet" },
  blue: { rail: "bg-accent-blue", kicker: "text-accent-blue" },
  amber: { rail: "bg-accent-amber", kicker: "text-amber-ink" },
  gray: { rail: "bg-line-strong", kicker: "text-faint" },
};

export function FindingCard({ finding }: { finding: Finding }) {
  const accent = ACCENT[finding.accent];
  const muted = finding.setAside;

  return (
    <article
      className={cn(
        "relative overflow-hidden rounded-card border border-line bg-white",
        muted && "bg-sunken/40",
      )}
    >
      <span
        aria-hidden
        className={cn("absolute inset-y-0 left-0 w-[3px]", accent.rail)}
      />

      <div className="py-4 pl-6 pr-5">
        <div className="flex items-start justify-between gap-4">
          <p
            className={cn(
              "text-[12px] font-bold uppercase leading-snug tracking-wider",
              accent.kicker,
            )}
          >
            {finding.kicker}
            <span className="font-semibold text-faint"> · {finding.context}</span>
          </p>

          {muted ? (
            <Badge variant="muted" className="shrink-0">
              Set aside
            </Badge>
          ) : (
            <Badge variant="confidence" className="shrink-0">
              {finding.confidenceLabel} · {finding.confidenceScore}/10
            </Badge>
          )}
        </div>

        <h3
          className={cn(
            "mt-1.5 text-[17px] font-bold leading-snug",
            muted ? "text-ink-soft" : "text-navy-900",
          )}
        >
          {finding.headline}
        </h3>

        <p className="mt-2.5 text-[14.5px] leading-relaxed text-muted-ink">
          {finding.body}
        </p>

        {finding.soWhat && (
          <div className="mt-4">
            <p
              className={cn(
                "text-[11.5px] font-bold uppercase tracking-wider",
                accent.kicker,
              )}
            >
              So what
            </p>
            <p className="mt-1 text-[14.5px] leading-relaxed text-muted-ink">
              {finding.soWhat}
            </p>
          </div>
        )}
      </div>
    </article>
  );
}
