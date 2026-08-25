"use client";

import { formatStamp } from "@/lib/format";

import { useMemo, useState } from "react";
import {
  Loader2,
  PanelLeftClose,
  Quote,
  Search,
  SlidersHorizontal,
  SquarePen,
} from "lucide-react";
import { Button } from "@repo/ui/components/ui/button";
import { Input } from "@repo/ui/components/ui/input";
import { cn } from "@repo/ui/lib/utils";
import { APP_NAME, APP_TAGLINE } from "@/lib/data";
import type { HistoryEntry } from "@/lib/types";

export function Sidebar({
  history,
  activeId,
  loadingId,
  onCollapse,
  onNewChat,
  onSelect,
}: {
  history: HistoryEntry[];
  activeId: string | null;
  loadingId: string | null;
  onCollapse: () => void;
  onNewChat: () => void;
  onSelect: (id: string) => void;
}) {
  const [query, setQuery] = useState("");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return history;
    return history.filter((h) => h.title.toLowerCase().includes(q));
  }, [query, history]);

  return (
    <aside className="flex h-full w-[300px] shrink-0 flex-col border-r border-line bg-white">
      <div className="flex items-center justify-between px-4 pb-3 pt-4">
        <div className="flex items-center gap-2">
          <Quote className="size-6 shrink-0 fill-navy-800 text-navy-800" />
          <div className="leading-none">
            <p className="text-[19px] font-bold tracking-tight text-navy-800">
              {APP_NAME}
            </p>
            <p className="mt-0.5 text-[10px] font-medium uppercase tracking-wider text-faint">
              {APP_TAGLINE}
            </p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onCollapse}
          aria-label="Collapse sidebar"
          className="text-faint hover:text-ink"
        >
          <PanelLeftClose className="size-[18px]" />
        </Button>
      </div>

      <div className="px-4 pb-3">
        <Button
          onClick={onNewChat}
          className="h-11 w-full gap-2 rounded-lg bg-navy-900 text-[15px] hover:bg-navy-800"
        >
          <SquarePen className="size-[18px]" />
          New chat
        </Button>
      </div>

      <div className="px-4 pb-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search history"
            className="h-10 rounded-lg border-line pl-9 text-[14px]"
          />
        </div>
      </div>

      <nav className="scrollbar-slim min-h-0 flex-1 overflow-y-auto px-2 pb-2">
        {results.length === 0 ? (
          <p className="px-3 py-6 text-center text-[13px] leading-relaxed text-faint">
            {history.length === 0
              ? "No conversations yet. Ask a question to start one."
              : `No conversations match “${query}”.`}
          </p>
        ) : (
          <ul className="space-y-0.5">
            {results.map((item) => {
              const active = item.id === activeId;
              return (
                <li key={item.id}>
                  <button
                    onClick={() => onSelect(item.id)}
                    className={cn(
                      "flex w-full items-start gap-2 rounded-lg px-3 py-2 text-left transition-colors",
                      active ? "bg-active" : "hover:bg-hover",
                    )}
                  >
                    <span className="min-w-0 flex-1">
                      <span
                        className={cn(
                          "line-clamp-1 block text-[13.5px] leading-snug",
                          active
                            ? "font-semibold text-navy-800"
                            : "text-ink-soft",
                        )}
                      >
                        {item.title}
                      </span>
                      <span
                        className="block text-[12px] text-faint"
                        suppressHydrationWarning
                      >
                        {formatStamp(item.timestamp)}
                      </span>
                    </span>
                    {loadingId === item.id && (
                      <Loader2 className="mt-0.5 size-3.5 shrink-0 animate-spin text-faint" />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </nav>

      <div className="border-t border-line p-3">
        <button className="flex w-full items-center gap-2.5 rounded-lg border border-line px-3 py-2.5 text-[13.5px] text-ink-soft transition-colors hover:bg-hover">
          <SlidersHorizontal className="size-4 text-faint" />
          Edit agent instructions
        </button>
        <div className="mt-2 flex items-center gap-2.5 px-1 py-1.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-navy-900 text-[13px] font-semibold text-white">
            GS
          </span>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-[13.5px] font-medium text-ink">
              gabriel.santos
            </p>
            <p className="truncate text-[12px] text-faint">newpage.io</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
