import { BarChart3 } from "lucide-react";
import type { NoteStep } from "@/lib/types";

export function NoteBlock({ step }: { step: NoteStep }) {
  return (
    <div className="rounded-card border border-line bg-white p-4">
      <div className="flex items-center gap-2 text-[13px]">
        <BarChart3 className="size-4 text-navy-600" />
        <span className="font-semibold text-ink">Prepared output</span>
      </div>
      <p className="mt-2 text-[13.5px] leading-relaxed text-muted-ink">
        {step.detail}
      </p>
    </div>
  );
}
