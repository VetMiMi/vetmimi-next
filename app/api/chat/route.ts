import { hasLocale } from "next-intl";
import { publicApi } from "@/lib/api/client";
import { ApiError, problemResponse } from "@/lib/api/problem";
import type { ChatMessage, ChatReply, ChatRequest } from "@/lib/api/types/chat";
import { knowledgeFor } from "@/lib/chat/knowledge";
import { routing } from "@/i18n/routing";

// One turn of the website chat: the browser asks Next, Next asks the API
// with the service key. The site's own text is added here, so the
// browser can never choose what the assistant answers from. Nothing is
// stored and no message is logged.
export const dynamic = "force-dynamic";

const MAX_MESSAGES = 20;
const MAX_CHARACTERS = 1000;
// The API gives Gemini up to 30 seconds.
const TIMEOUT_MS = 30_000;

export async function POST(request: Request) {
  const turn = parseTurn(await request.json().catch(() => null));
  if (!turn) {
    return problemResponse(
      new ApiError({ status: 400, code: "invalid_request" }),
    );
  }

  try {
    const body: ChatRequest = {
      ...turn,
      knowledge: await knowledgeFor(turn.locale),
    };
    const reply = await publicApi({ timeoutMs: TIMEOUT_MS }).post<ChatReply>(
      "/public/chat",
      body,
    );
    return Response.json(reply, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const failure = error instanceof ApiError ? error : ApiError.unavailable();
    console.error(`chat: ${failure.status} ${failure.code}`);
    return problemResponse(failure);
  }
}

function isMessage(value: unknown): value is ChatMessage {
  if (typeof value !== "object" || value === null) return false;
  const { role, text } = value as Record<string, unknown>;
  return (
    (role === "user" || role === "assistant") &&
    typeof text === "string" &&
    text.trim() !== "" &&
    text.length <= MAX_CHARACTERS
  );
}

// The locale and messages of a valid request, and nothing else it sent.
function parseTurn(body: unknown): Omit<ChatRequest, "knowledge"> | null {
  if (typeof body !== "object" || body === null) return null;
  const { locale, messages } = body as Record<string, unknown>;
  if (!hasLocale(routing.locales, locale)) return null;
  if (!Array.isArray(messages) || !messages.every(isMessage)) return null;
  if (messages.length < 1 || messages.length > MAX_MESSAGES) return null;
  if (messages[messages.length - 1].role !== "user") return null;
  return {
    locale,
    messages: messages.map(({ role, text }) => ({ role, text })),
  };
}
