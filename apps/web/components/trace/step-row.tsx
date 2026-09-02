"use client";

import { useState } from "react";
import {
  BarChart3,
  BookMarked,
  ChevronDown,
  ChevronRight,
  Database,
  FileSearch,
  RotateCw,
  Snowflake,
} from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@repo/ui/components/ui/collapsible";
import { cn } from "@repo/ui/lib/utils";
import { formatDuration } from "@/lib/format";
import type { TraceStep } from "@/lib/types";
import { SqlBlock } from "./sql-block";
import { SearchBlock } from "./search-block";
import { NoteBlock } from "./note-block";

/**
 * Six meanings, not three. The kind alone said "a query", "a search" or
 * "neither", which left the two warehouses indistinguishable, the corpus
 * indistinguishable from six hand-written notes, and a failed retry wearing the
 * same icon as the finished answer.
 *
 * Falls back to the icon for the kind when a step predates the source and
 * outcome fields, so older conversations still render.
 */
function iconFor(step: TraceStep) {
  if (step.kind === "sql") {
    return /snowflake/i.test(step.source)
      ? { Icon: Snowflake, title: "Queried Snowflake — ledger and helpdesk" }
      : { Icon: Database, title: "Queried Supabase — the market panel" };
  }
  if (step.kind === "search") {
    return /note/i.test(step.source ?? "")
      ? { Icon: BookMarked, title: "Searched the curated research notes" }
      : { Icon: FileSearch, title: "Searched the market research corpus" };
  }
  return step.outcome === "retry"
    ? { Icon: RotateCw, title: "A call failed and was retried" }
    : { Icon: BarChart3, title: "Composed the answer" };
}

/** One collapsible line in the trace: summary always visible, evidence on demand. */
export function StepRow({
  step,
  defaultOpen = false,
}: {
  step: TraceStep;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const { Icon, title } = iconFor(step);

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger
        className={cn(
          "group flex w-full items-start gap-2 rounded-md px-1.5 py-1.5 text-left transition-colors hover:bg-sunken",
          open && "bg-sunken/60",
        )}
      >
        {open ? (
          <ChevronDown className="mt-0.5 size-4 shrink-0 text-faint" />
        ) : (
          <ChevronRight className="mt-0.5 size-4 shrink-0 text-faint" />
        )}
        {/* The span carries the tooltip: lucide icons take no title prop. */}
        <span title={title} className="mt-0.5 flex shrink-0">
          <Icon
            aria-label={title}
            className={cn(
              "size-4",
              step.kind === "note" && step.outcome === "retry"
                ? "text-amber-600 dark:text-amber-500"
                : "text-muted-ink",
            )}
          />
        </span>
        <span className="flex-1 text-[14px] leading-snug text-ink-soft group-hover:text-ink">
          {step.label}
        </span>
        <span className="mt-0.5 shrink-0 font-mono text-[11.5px] text-faint opacity-0 transition-opacity group-hover:opacity-100">
          {formatDuration(step.durationMs)}
        </span>
      </CollapsibleTrigger>

      <CollapsibleContent className="overflow-hidden">
        <div className="pb-2 pl-7 pt-2">
          {step.kind === "sql" && <SqlBlock step={step} />}
          {step.kind === "search" && <SearchBlock step={step} />}
          {step.kind === "note" && <NoteBlock step={step} />}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}
