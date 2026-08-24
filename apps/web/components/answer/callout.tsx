import { AlertTriangle, HelpCircle } from "lucide-react";
import { cn } from "@repo/ui/lib/utils";
import type { CalloutTone } from "@/lib/types";

const TONE = {
  assumption: {
    wrap: "bg-amber-wash",
    ink: "text-amber-ink",
    Icon: HelpCircle,
  },
  warning: {
    wrap: "bg-navy-50 ring-1 ring-inset ring-navy-100",
    ink: "text-navy-700",
    Icon: AlertTriangle,
  },
} as const;

/** A flag the reader is meant to act on — an assumption to confirm, or a
 *  caveat that changes how the numbers above should be read. */
export function Callout({
  tone,
  eyebrow,
  text,
}: {
  tone: CalloutTone;
  eyebrow: string;
  text: string;
}) {
  const { wrap, ink, Icon } = TONE[tone];
  return (
    <div className={cn("rounded-card px-5 py-4", wrap)}>
      <p
        className={cn(
          "flex items-center gap-2 text-[11.5px] font-bold uppercase tracking-wider",
          ink,
        )}
      >
        <Icon className="size-4" />
        {eyebrow}
      </p>
      <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">{text}</p>
    </div>
  );
}
