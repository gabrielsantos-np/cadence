import "server-only";
import { randomUUID } from "node:crypto";
import { appDb } from "./db";
import type {
  AnswerBlock,
  Conversation,
  HistoryEntry,
  Message,
  TraceStep,
} from "../types";

/** Relative timestamps, matching the sidebar's "Tue, 2:25pm" style. */
function formatStamp(date: Date): string {
  const day = date.toLocaleDateString("en-US", { weekday: "short" });
  const time = date
    .toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
    .toLowerCase()
    .replace(" ", "");
  return `${day}, ${time}`;
}

export async function listConversations(limit = 40): Promise<HistoryEntry[]> {
  const { rows } = await appDb().query(
    `SELECT id, title, updated_at
       FROM app.conversation
      ORDER BY updated_at DESC
      LIMIT $1`,
    [limit],
  );
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    timestamp: formatStamp(new Date(r.updated_at)),
  }));
}

export async function createConversation(title: string): Promise<string> {
  const id = randomUUID();
  await appDb().query(
    `INSERT INTO app.conversation (id, title) VALUES ($1, $2)`,
    [id, title],
  );
  return id;
}

export async function renameConversation(id: string, title: string) {
  await appDb().query(`UPDATE app.conversation SET title = $2 WHERE id = $1`, [
    id,
    title,
  ]);
}

export async function loadConversation(
  id: string,
): Promise<Conversation | null> {
  const db = appDb();
  const head = await db.query(
    `SELECT id, title, updated_at FROM app.conversation WHERE id = $1`,
    [id],
  );
  const row = head.rows[0];
  if (!row) return null;

  const { rows: messageRows } = await db.query(
    `SELECT id, role, payload FROM app.message
      WHERE conversation_id = $1 ORDER BY seq`,
    [id],
  );

  const messages: Message[] = messageRows.map((m) => {
    if (m.role === "user") {
      return { id: m.id, role: "user", text: m.payload.text as string };
    }
    const steps = (m.payload.steps ?? []) as TraceStep[];
    return {
      id: m.id,
      role: "engine",
      status: "done",
      steps,
      revealed: steps.length,
      blocks: (m.payload.blocks ?? []) as AnswerBlock[],
      elapsedMs: m.payload.elapsedMs as number | undefined,
    };
  });

  return {
    id: row.id,
    title: row.title,
    timestamp: formatStamp(new Date(row.updated_at)),
    messages,
  };
}

/** Appends one message and bumps the conversation's updated_at in a single transaction. */
export async function appendMessage(
  conversationId: string,
  role: "user" | "engine",
  payload: Record<string, unknown>,
): Promise<string> {
  const db = appDb();
  const client = await db.connect();
  const id = randomUUID();
  try {
    await client.query("BEGIN");
    await client.query(
      `INSERT INTO app.message (id, conversation_id, seq, role, payload)
       VALUES ($1, $2,
               COALESCE((SELECT MAX(seq) + 1 FROM app.message WHERE conversation_id = $2), 1),
               $3, $4)`,
      [id, conversationId, role, JSON.stringify(payload)],
    );
    await client.query(
      `UPDATE app.conversation SET updated_at = NOW() WHERE id = $1`,
      [conversationId],
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
  return id;
}

/** The last few turns, flattened for the model's context on a follow-up. */
export async function priorTurns(
  conversationId: string,
  limit = 6,
): Promise<Array<{ role: "user" | "assistant"; content: string }>> {
  const { rows } = await appDb().query(
    `SELECT role, payload FROM app.message
      WHERE conversation_id = $1
      ORDER BY seq DESC LIMIT $2`,
    [conversationId, limit],
  );
  return rows
    .reverse()
    .map((r) => {
      if (r.role === "user") {
        return { role: "user" as const, content: r.payload.text as string };
      }
      // Only the prose survives into context — replaying whole result sets
      // would crowd out the current question for little benefit.
      const blocks = (r.payload.blocks ?? []) as AnswerBlock[];
      const text = blocks
        .filter((b) => b.type === "text" || b.type === "bottomLine")
        .map((b) => ("text" in b ? b.text : ""))
        .join("\n\n");
      return { role: "assistant" as const, content: text || "(answered)" };
    })
    .filter((t) => t.content.trim().length > 0);
}
