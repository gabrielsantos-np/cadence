import { NextResponse } from "next/server";
import { listConversations, loadConversation } from "@/lib/server/conversations";

export const dynamic = "force-dynamic";

/** GET /api/conversations           → the sidebar list
 *  GET /api/conversations?id=<uuid> → one full conversation */
export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id");
  try {
    if (id) {
      const conversation = await loadConversation(id);
      if (!conversation) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
      }
      return NextResponse.json(conversation);
    }
    return NextResponse.json({ conversations: await listConversations() });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
