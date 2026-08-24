"use client";

import { useRef, useState } from "react";
import { ArrowUp, ChevronDown, ImagePlus } from "lucide-react";
import { Button } from "@repo/ui/components/ui/button";
import { Textarea } from "@repo/ui/components/ui/textarea";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@repo/ui/components/ui/dropdown-menu";

const MODELS = ["Sonnet 5 · Medium", "Sonnet 5 · High", "Opus 5 · High"];

export function Composer({
  onSubmit,
  busy,
}: {
  onSubmit: (text: string) => void;
  busy: boolean;
}) {
  const [value, setValue] = useState("");
  const [model, setModel] = useState(MODELS[0]!);
  const ref = useRef<HTMLTextAreaElement>(null);

  function send() {
    const text = value.trim();
    if (!text || busy) return;
    onSubmit(text);
    setValue("");
    if (ref.current) ref.current.style.height = "auto";
  }

  return (
    <div className="shrink-0 bg-gradient-to-t from-white via-white to-transparent px-5 pb-5 pt-3">
      <div className="mx-auto w-full max-w-[860px] rounded-2xl border border-line-strong bg-white shadow-sm focus-within:border-navy-300">
        <Textarea
          ref={ref}
          rows={1}
          value={value}
          disabled={busy}
          onChange={(e) => {
            setValue(e.target.value);
            e.target.style.height = "auto";
            e.target.style.height = `${Math.min(e.target.scrollHeight, 200)}px`;
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
          placeholder={busy ? "Working…" : "Ask a follow-up…"}
          className="max-h-[200px] min-h-[52px] px-5 py-4 text-[15px]"
        />

        <div className="flex items-center gap-2 px-3 pb-3">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Attach an image"
            className="text-faint hover:text-ink"
          >
            <ImagePlus className="size-[18px]" />
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 rounded-full border-line text-ink-soft"
              >
                {model}
                <ChevronDown className="size-3.5 text-faint" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuLabel>Model</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {MODELS.map((m) => (
                <DropdownMenuItem key={m} onSelect={() => setModel(m)}>
                  {m}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <div className="flex-1" />

          <Button
            size="icon"
            onClick={send}
            disabled={!value.trim() || busy}
            aria-label="Send message"
            className="rounded-full bg-navy-900 disabled:bg-line-strong disabled:opacity-100"
          >
            <ArrowUp className="size-[18px]" />
          </Button>
        </div>
      </div>

      <p className="mt-2 text-center text-[11.5px] text-faint">
        Answers are generated from the market dataset. Every figure is traceable
        to the query that produced it.
      </p>
    </div>
  );
}
