import { Sparkles } from "lucide-react";
import { APP_NAME } from "@/lib/data";
import type { AnswerBlock, Message as MessageT } from "@/lib/types";
import { WorkSummary } from "./trace/work-summary";
import { MetricGrid } from "./answer/metric-grid";
import { Callout } from "./answer/callout";
import { FindingCard } from "./answer/finding-card";
import { BarChartCard, LineChartCard } from "./answer/charts";
import { RichText } from "./rich-text";

function Block({ block }: { block: AnswerBlock }) {
  switch (block.type) {
    case "text":
      return (
        <p className="text-[15.5px] leading-relaxed text-ink-soft">
          <RichText text={block.text} />
        </p>
      );
    case "metrics":
      return <MetricGrid items={block.items} />;
    case "callout":
      return (
        <Callout tone={block.tone} eyebrow={block.eyebrow} text={block.text} />
      );
    case "finding":
      return <FindingCard finding={block.finding} />;
    case "lineChart":
      return <LineChartCard chart={block.chart} />;
    case "barChart":
      return <BarChartCard chart={block.chart} />;
    case "bottomLine":
      return (
        <div className="rounded-card border-l-[3px] border-navy-800 bg-navy-50/60 px-5 py-4">
          <p className="text-[15.5px] leading-relaxed text-ink-soft">
            <RichText text={block.text} />
          </p>
        </div>
      );
  }
}

export function Message({ message }: { message: MessageT }) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[76%] rounded-2xl bg-bubble px-5 py-3.5">
          <p className="text-[15.5px] leading-relaxed text-ink">
            {message.text}
          </p>
        </div>
      </div>
    );
  }

  const running = message.status === "running";
  const complete = message.revealed >= message.steps.length && !running;

  return (
    <div className="flex gap-3">
      <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full border border-navy-200 bg-white">
        <Sparkles className="size-[18px] text-navy-600" />
      </span>

      <div className="min-w-0 flex-1">
        <p className="flex items-baseline gap-2">
          <span className="text-[15px] font-bold text-navy-800">
            {APP_NAME}
          </span>
          <span className="text-[13px] text-faint">· engine response</span>
        </p>

        <div className="mt-2">
          <WorkSummary
            steps={message.steps}
            revealed={message.revealed}
            running={running}
            startedAt={message.startedAt}
            elapsedMs={message.elapsedMs}
            defaultOpen={running}
          />
        </div>

        {complete && (
          <div className="mt-5 space-y-6">
            {message.blocks.map((block, i) => (
              <Block key={i} block={block} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
