import type { AnswerBlock, TraceStep } from "./types";

/** One event from the chat stream, whatever the wire framing was. */
export type StreamEvent =
  | { type: "conversation"; id: string; isNew: boolean }
  | { type: "step"; step: TraceStep; elapsedMs?: number }
  | { type: "answer"; blocks: AnswerBlock[]; elapsedMs?: number }
  | { type: "error"; message: string }
  | { type: "done" };

/**
 * Read a chat stream, transparently handling both wire formats.
 *
 * The Next.js route streams newline-delimited JSON, where each line carries
 * its own `type`. The Python backend streams Server-Sent Events, where the
 * name is on an `event:` line and the JSON payload on a `data:` line. Both
 * collapse to the same `StreamEvent`, so callers never see the difference.
 *
 * Temporary: delete the NDJSON half once `app/api/chat` is gone.
 */
export async function* readChatStream(
  response: Response,
): AsyncGenerator<StreamEvent> {
  if (!response.body) return;

  const isSse = (response.headers.get("content-type") ?? "").includes(
    "text/event-stream",
  );
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  // SSE separates frames with a blank line; NDJSON with a single newline.
  const separator = isSse ? "\n\n" : "\n";
  const parse = isSse ? parseSseFrame : parseJsonLine;
  let buffer = "";

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    // A chunk can split a frame, so hold the remainder until its separator
    // arrives. \r\n is normalised so CRLF from a proxy cannot break framing.
    buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, "\n");

    const parts = buffer.split(separator);
    buffer = parts.pop() ?? "";
    for (const part of parts) {
      const event = parse(part);
      if (event) yield event;
    }
  }

  const trailing = parse(buffer);
  if (trailing) yield trailing;
}

function parseJsonLine(line: string): StreamEvent | null {
  if (!line.trim()) return null;
  try {
    return JSON.parse(line) as StreamEvent;
  } catch {
    return null;
  }
}

function parseSseFrame(frame: string): StreamEvent | null {
  if (!frame.trim()) return null;

  let name = "";
  const data: string[] = [];

  for (const line of frame.split("\n")) {
    // A line starting with ":" is a comment — used for keep-alives.
    if (!line || line.startsWith(":")) continue;
    if (line.startsWith("event:")) {
      name = line.slice("event:".length).trim();
    } else if (line.startsWith("data:")) {
      // Exactly one optional leading space is part of the framing, per spec.
      data.push(line.slice("data:".length).replace(/^ /, ""));
    }
  }

  if (!name || data.length === 0) return null;

  try {
    // The event name lives in the framing rather than the payload, so it is
    // merged back in to give callers one shape to match on.
    const payload = JSON.parse(data.join("\n")) as Record<string, unknown>;
    return { ...payload, type: name } as StreamEvent;
  } catch {
    return null;
  }
}
