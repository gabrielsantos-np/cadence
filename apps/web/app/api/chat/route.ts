import { runAnalyst, titleFor } from "@/lib/server/analyst";
import {
  appendMessage,
  createConversation,
  priorTurns,
} from "@/lib/server/conversations";
import type { AnswerBlock, TraceStep } from "@/lib/types";
import { isKnownModel } from "@/lib/models";

export const dynamic = "force-dynamic";
// The analyst can run for a minute or more across many queries.
export const maxDuration = 300;

interface ChatRequest {
  question?: string;
  conversationId?: string | null;
  model?: string;
}

/**
 * POST /api/chat
 *
 * Streams newline-delimited JSON so the trace renders as it happens rather than
 * arriving in one lump at the end. Events: `conversation`, `step`, `answer`,
 * `error`, `done`.
 */
export async function POST(request: Request) {
  let body: ChatRequest;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  // Only ids from the published list may reach the provider — never pass an
  // arbitrary client-supplied model string through to the API.
  const model =
    body.model && isKnownModel(body.model) ? body.model : undefined;

  const question = body.question?.trim();
  if (!question) {
    return Response.json({ error: "A question is required." }, { status: 400 });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: Record<string, unknown>) =>
        controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));

      try {
        // A conversation is created on the first question, not when "New chat"
        // is pressed — an empty conversation would only clutter the sidebar.
        const runStarted = Date.now();
        let conversationId = body.conversationId ?? null;
        let isNew = false;
        if (!conversationId) {
          conversationId = await createConversation(await titleFor(question));
          isNew = true;
        }
        send({ type: "conversation", id: conversationId, isNew });

        await appendMessage(conversationId, "user", { text: question });

        const history = isNew ? [] : await priorTurns(conversationId);
        const steps: TraceStep[] = [];
        let blocks: AnswerBlock[] = [];
        let failure: string | null = null;

        // Caught here rather than by the outer handler: whatever goes wrong,
        // the engine turn still has to be persisted. Letting it escape leaves a
        // conversation with a user message and no reply.
        try {
          for await (const event of runAnalyst(question, history, model)) {
            if (event.type === "step") {
              steps.push(event.step);
              send({
              type: "step",
              step: event.step,
              elapsedMs: Date.now() - runStarted,
            });
            } else if (event.type === "answer") {
              blocks = event.blocks;
            } else {
              failure = event.message;
            }
          }
        } catch (error) {
          failure = error instanceof Error ? error.message : String(error);
        }

        if (failure && blocks.length === 0) {
          // Persist the failure alongside the trace: the queries that did run
          // are still worth keeping, and the conversation stays coherent.
          blocks = [
            {
              type: "callout",
              tone: "warning",
              eyebrow: "The analyst could not complete this answer",
              text: failure,
            },
          ];
        }

        const elapsedMs = Date.now() - runStarted;
        await appendMessage(conversationId, "engine", { steps, blocks, elapsedMs });
        send({ type: "answer", blocks, elapsedMs });
        if (failure) send({ type: "error", message: failure });
        send({ type: "done" });
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        send({ type: "error", message });
        send({ type: "done" });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
