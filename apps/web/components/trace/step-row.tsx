"use client";

import { useState } from "react";
import {
  BarChart3,
  ChevronDown,
  ChevronRight,
  Database,
  FileSearch,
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

const ICONS = {
  sql: Database,
  search: FileSearch,
  note: BarChart3,
} as const;

/** One collapsible line in the trace: summary always visible, evidence on demand. */
export function StepRow({
  step,
  defaultOpen = false,
}: {
  step: TraceStep;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const Icon = ICONS[step.kind];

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
        <Icon className="mt-0.5 size-4 shrink-0 text-muted-ink" />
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
