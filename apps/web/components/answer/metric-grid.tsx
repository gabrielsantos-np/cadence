import { Card } from "@repo/ui/components/ui/card";
import { cn } from "@repo/ui/lib/utils";
import type { Metric } from "@/lib/types";

const TREND = {
  up: "text-accent-amber",
  down: "text-accent-blue",
  flat: "text-navy-900",
} as const;

/** The headline figures that open an answer. */
export function MetricGrid({ items }: { items: Metric[] }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((metric) => (
        <Card key={metric.label} className="bg-white p-4 shadow-none">
          <p className="text-[11px] font-semibold uppercase leading-tight tracking-wider text-faint">
            {metric.label}
          </p>
          <p
            className={cn(
              "mt-2 text-[27px] font-bold leading-none tracking-tight",
              metric.trend ? TREND[metric.trend] : "text-navy-900",
            )}
          >
            {metric.value}
          </p>
          <p className="mt-2 text-[13px] leading-snug text-muted-ink">
            {metric.note}
          </p>
        </Card>
      ))}
    </div>
  );
}
