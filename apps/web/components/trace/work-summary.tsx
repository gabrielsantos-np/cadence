"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight, Clock, Loader2 } from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@repo/ui/components/ui/collapsible";
import { formatDuration } from "@/lib/format";
import type { TraceStep } from "@/lib/types";
import { StepRow } from "./step-row";

/**
 * The "Worked for 5m 17s · 15 steps" pill. Collapsed it is a receipt; expanded
 * it is the full audit trail of queries and sources behind the answer.
 */
export function WorkSummary({
  steps,
  revealed,
  running,
  defaultOpen = false,
}: {
  steps: TraceStep[];
  revealed: number;
  running: boolean;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const visible = steps.slice(0, revealed);
  const elapsed = visible.reduce((sum, step) => sum + step.durationMs, 0);

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger className="inline-flex items-center gap-2 rounded-full bg-sunken px-3 py-1.5 text-[13px] text-muted-ink transition-colors hover:bg-navy-100 hover:text-navy-800">
        {open ? (
          <ChevronDown className="size-3.5" />
        ) : (
          <ChevronRight className="size-3.5" />
        )}
        {running ? (
          <Loader2 className="size-3.5 animate-spin text-navy-600" />
        ) : (
          <Clock className="size-3.5" />
        )}
        <span className="font-medium">
          {running ? "Working" : "Worked"} for {formatDuration(elapsed)}
        </span>
        <span className="text-faint">·</span>
        <span>
          {visible.length} step{visible.length === 1 ? "" : "s"}
        </span>
      </CollapsibleTrigger>

      <CollapsibleContent>
        <div className="mt-2 space-y-0.5 border-l border-line pl-3">
          {visible.map((step, i) => (
            <StepRow
              key={step.id}
              step={step}
              defaultOpen={i === 0 && !running}
            />
          ))}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}
