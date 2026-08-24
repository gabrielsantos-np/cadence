"use client";

import { useEffect, useState } from "react";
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
  startedAt,
  elapsedMs,
  defaultOpen = false,
}: {
  steps: TraceStep[];
  revealed: number;
  running: boolean;
  startedAt?: number;
  elapsedMs?: number;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const [tick, setTick] = useState(0);
  const visible = steps.slice(0, revealed);

  // The counter ticks here rather than in the parent so a running answer
  // re-renders this pill once a second instead of the whole message tree.
  useEffect(() => {
    if (!running || startedAt === undefined) return;
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, [running, startedAt]);

  // Wall clock, not the sum of step durations — the queries take milliseconds
  // and the elapsed time is almost entirely model latency between tool calls.
  const elapsed =
    running && startedAt !== undefined
      ? Date.now() - startedAt
      : (elapsedMs ??
        visible.reduce((sum, step) => sum + step.durationMs, 0));
  void tick;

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
