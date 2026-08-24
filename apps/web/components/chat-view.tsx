"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, Sparkles } from "lucide-react";
import { Button } from "@repo/ui/components/ui/button";
import { SUGGESTED_PROMPTS } from "@/lib/data";
import { DEFAULT_MODEL, type ModelOption } from "@/lib/models";
import type {
  AnswerBlock,
  Conversation,
  EngineMessage,
  HistoryEntry,
  Message,
  TraceStep,
} from "@/lib/types";
import { Sidebar } from "./sidebar";
import { TopBar } from "./top-bar";
import { Composer } from "./composer";
import { Message as MessageRow } from "./message";

const NEW_CHAT_TITLE = "New chat";

/** One newline-delimited JSON event from /api/chat. */
type StreamEvent =
  | { type: "conversation"; id: string; isNew: boolean }
  | { type: "step"; step: TraceStep; elapsedMs?: number }
  | { type: "answer"; blocks: AnswerBlock[]; elapsedMs?: number }
  | { type: "error"; message: string }
  | { type: "done" };

export function ChatView({
  initialHistory,
  initialConversation,
}: {
  initialHistory: HistoryEntry[];
  initialConversation: Conversation | null;
}) {
  const [history, setHistory] = useState(initialHistory);
  const [conversationId, setConversationId] = useState<string | null>(
    initialConversation?.id ?? null,
  );
  const [title, setTitle] = useState(
    initialConversation?.title ?? NEW_CHAT_TITLE,
  );
  const [messages, setMessages] = useState<Message[]>(
    initialConversation?.messages ?? [],
  );
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [busy, setBusy] = useState(false);
  const [model, setModel] = useState<ModelOption>(DEFAULT_MODEL);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages]);

  const refreshHistory = useCallback(async () => {
    try {
      const res = await fetch("/api/conversations");
      if (!res.ok) return;
      const data = (await res.json()) as { conversations: HistoryEntry[] };
      setHistory(data.conversations);
    } catch {
      // A stale sidebar is not worth surfacing.
    }
  }, []);

  const startNewChat = useCallback(() => {
    if (busy) return;
    setConversationId(null);
    setTitle(NEW_CHAT_TITLE);
    setMessages([]);
    setError(null);
  }, [busy]);

  const openConversation = useCallback(
    async (id: string) => {
      if (busy || id === conversationId) return;
      setLoadingId(id);
      setError(null);
      try {
        const res = await fetch(`/api/conversations?id=${id}`);
        if (!res.ok) throw new Error("Could not load that conversation.");
        const conversation = (await res.json()) as Conversation;
        setConversationId(conversation.id);
        setTitle(conversation.title);
        setMessages(conversation.messages);
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      } finally {
        setLoadingId(null);
      }
    },
    [busy, conversationId],
  );

  const handleSubmit = useCallback(
    async (question: string) => {
      if (busy) return;
      setBusy(true);
      setError(null);

      const engineId = `engine-${Date.now()}`;
      setMessages((prev) => [
        ...prev,
        { id: `user-${Date.now()}`, role: "user", text: question },
        {
          id: engineId,
          role: "engine",
          status: "running",
          steps: [],
          revealed: 0,
          blocks: [],
          startedAt: Date.now(),
        },
      ]);

      const patchEngine = (patch: Partial<EngineMessage>) =>
        setMessages((prev) =>
          prev.map((m) =>
            m.id === engineId && m.role === "engine"
              ? ({ ...m, ...patch } as EngineMessage)
              : m,
          ),
        );

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question, conversationId, model: model.id }),
        });
        if (!res.ok || !res.body) {
          const detail = await res.text().catch(() => "");
          throw new Error(detail || `Request failed (${res.status}).`);
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        const steps: TraceStep[] = [];

        // Newline-delimited JSON: a chunk can split a line, so keep the
        // remainder in the buffer until its newline arrives.
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            if (!line.trim()) continue;
            let event: StreamEvent;
            try {
              event = JSON.parse(line) as StreamEvent;
            } catch {
              continue;
            }

            if (event.type === "conversation") {
              setConversationId(event.id);
              if (event.isNew) void refreshHistory();
            } else if (event.type === "step") {
              steps.push(event.step);
              patchEngine({ steps: [...steps], revealed: steps.length });
            } else if (event.type === "answer") {
              patchEngine({
                blocks: event.blocks,
                status: "done",
                elapsedMs: event.elapsedMs,
              });
            } else if (event.type === "error") {
              setError(event.message);
            }
          }
        }

        patchEngine({ status: "done" });
        void refreshHistory();
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
        patchEngine({ status: "done" });
      } finally {
        setBusy(false);
      }
    },
    [busy, conversationId, model, refreshHistory],
  );

  const empty = messages.length === 0;

  return (
    <div className="flex h-dvh overflow-hidden bg-white">
      {sidebarOpen && (
        <Sidebar
          history={history}
          activeId={conversationId}
          loadingId={loadingId}
          onCollapse={() => setSidebarOpen(false)}
          onNewChat={startNewChat}
          onSelect={openConversation}
        />
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          title={title}
          sidebarOpen={sidebarOpen}
          onExpand={() => setSidebarOpen(true)}
        />

        <div
          ref={scrollRef}
          className="scrollbar-slim min-h-0 flex-1 overflow-y-auto px-5 py-6"
        >
          <div className="mx-auto w-full max-w-[860px] space-y-8">
            {empty && (
              <div className="flex flex-col items-center px-4 py-16 text-center">
                <span className="flex size-12 items-center justify-center rounded-full border border-navy-200 bg-white">
                  <Sparkles className="size-6 text-navy-600" />
                </span>
                <h2 className="mt-4 text-[20px] font-bold text-navy-900">
                  Ask about the streaming market
                </h2>
                <p className="mt-2 max-w-[520px] text-[14.5px] leading-relaxed text-muted-ink">
                  Every answer is built from live queries against the dataset.
                  Expand the trace on any response to see the SQL that produced
                  each figure and the rows it returned.
                </p>
              </div>
            )}

            {messages.map((m) => (
              <MessageRow key={m.id} message={m} />
            ))}

            {error && (
              <div className="flex items-start gap-2.5 rounded-card border border-line bg-amber-wash px-4 py-3">
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-ink" />
                <p className="text-[14px] leading-relaxed text-ink-soft">
                  {error}
                </p>
              </div>
            )}

            {!busy && (
              <div className="flex flex-wrap gap-2 pt-2">
                {SUGGESTED_PROMPTS.map((prompt) => (
                  <Button
                    key={prompt}
                    variant="outline"
                    size="sm"
                    onClick={() => handleSubmit(prompt)}
                    className="h-auto whitespace-normal rounded-full border-line py-1.5 text-left text-ink-soft"
                  >
                    {prompt}
                  </Button>
                ))}
              </div>
            )}
          </div>
        </div>

        <Composer
          onSubmit={handleSubmit}
          busy={busy}
          model={model}
          onModelChange={setModel}
        />
      </div>
    </div>
  );
}
