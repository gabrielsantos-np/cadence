"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@repo/ui/components/ui/button";
import {
  ANSWER_BLOCKS,
  INITIAL_CONVERSATION,
  SUGGESTED_PROMPTS,
  TRACE_STEPS,
} from "@/lib/data";
import type { EngineMessage, Message } from "@/lib/types";
import { Sidebar } from "./sidebar";
import { TopBar } from "./top-bar";
import { Composer } from "./composer";
import { Message as MessageRow } from "./message";

/** Wall-clock delay between revealed steps. The elapsed time the UI reports is
 *  the sum of each step's own `durationMs`, so the receipt still reads as a
 *  real multi-minute run while the demo replays in seconds. */
const STEP_DELAY_MS = 620;

export function ChatView() {
  const [messages, setMessages] = useState<Message[]>(
    INITIAL_CONVERSATION.messages,
  );
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    const held = timers.current;
    return () => held.forEach(clearTimeout);
  }, []);

  const scrollToEnd = useCallback(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToEnd();
  }, [messages, scrollToEnd]);

  const handleSubmit = useCallback(
    (text: string) => {
      const runId = `run-${Date.now()}`;
      const engineId = `${runId}-engine`;

      setBusy(true);
      setMessages((prev) => [
        ...prev,
        { id: `${runId}-user`, role: "user", text },
        {
          id: engineId,
          role: "engine",
          status: "running",
          steps: TRACE_STEPS,
          revealed: 0,
          blocks: ANSWER_BLOCKS,
        },
      ]);

      // Reveal one step at a time, then settle into the finished answer.
      TRACE_STEPS.forEach((_, i) => {
        timers.current.push(
          setTimeout(
            () => {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === engineId && m.role === "engine"
                    ? ({ ...m, revealed: i + 1 } as EngineMessage)
                    : m,
                ),
              );
            },
            STEP_DELAY_MS * (i + 1),
          ),
        );
      });

      timers.current.push(
        setTimeout(
          () => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === engineId && m.role === "engine"
                  ? ({ ...m, status: "done" } as EngineMessage)
                  : m,
              ),
            );
            setBusy(false);
          },
          STEP_DELAY_MS * (TRACE_STEPS.length + 1),
        ),
      );
    },
    [],
  );

  return (
    <div className="flex h-dvh overflow-hidden bg-white">
      {sidebarOpen && <Sidebar onCollapse={() => setSidebarOpen(false)} />}

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          title={INITIAL_CONVERSATION.title}
          sidebarOpen={sidebarOpen}
          onExpand={() => setSidebarOpen(true)}
        />

        <div
          ref={scrollRef}
          className="scrollbar-slim min-h-0 flex-1 overflow-y-auto px-5 py-6"
        >
          <div className="mx-auto w-full max-w-[860px] space-y-8">
            {messages.map((m) => (
              <MessageRow key={m.id} message={m} />
            ))}

            {!busy && (
              <div className="flex flex-wrap gap-2 pt-2">
                {SUGGESTED_PROMPTS.map((prompt) => (
                  <Button
                    key={prompt}
                    variant="outline"
                    size="sm"
                    onClick={() => handleSubmit(prompt)}
                    className="rounded-full border-line text-ink-soft"
                  >
                    {prompt}
                  </Button>
                ))}
              </div>
            )}
          </div>
        </div>

        <Composer onSubmit={handleSubmit} busy={busy} />
      </div>
    </div>
  );
}
