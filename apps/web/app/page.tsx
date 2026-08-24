import { ChatView } from "@/components/chat-view";
import { listConversations, loadConversation } from "@/lib/server/conversations";
import type { Conversation, HistoryEntry } from "@/lib/types";

// Conversation state lives in Postgres, so this page cannot be prerendered.
export const dynamic = "force-dynamic";

export default async function Home() {
  let history: HistoryEntry[] = [];
  let conversation: Conversation | null = null;

  try {
    history = await listConversations();
    const mostRecent = history[0];
    if (mostRecent) conversation = await loadConversation(mostRecent.id);
  } catch {
    // The database may not be up yet. Render the empty state rather than a
    // crash — the composer will surface the real error on first use.
  }

  return (
    <ChatView initialHistory={history} initialConversation={conversation} />
  );
}
