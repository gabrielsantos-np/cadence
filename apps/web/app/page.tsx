import { ChatView } from "@/components/chat-view";
import { serverApiUrl } from "@/lib/api";
import type { Conversation, HistoryEntry } from "@/lib/types";

// Conversation state lives in the backend, so this page cannot be prerendered.
export const dynamic = "force-dynamic";

/**
 * The initial render fetches over HTTP like any other client.
 *
 * It used to import the persistence module and query Postgres directly, which
 * only worked while the backend lived inside this app. The backend is now a
 * separate service, so HTTP is the only integration point.
 */
async function getJson<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(serverApiUrl(path), { cache: "no-store" });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    // The backend may not be up yet. Render the empty state rather than a
    // crash — the composer will surface the real error on first use.
    return null;
  }
}

export default async function Home() {
  const list = await getJson<{ conversations: HistoryEntry[] }>(
    "/api/conversations",
  );
  const history = list?.conversations ?? [];

  const mostRecent = history[0];
  const conversation = mostRecent
    ? await getJson<Conversation>(`/api/conversations/${mostRecent.id}`)
    : null;

  return (
    <ChatView initialHistory={history} initialConversation={conversation} />
  );
}
