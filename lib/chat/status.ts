import "server-only";
import { apiConfigured, publicApi } from "@/lib/api/client";
import type { PublicBookableServiceList } from "@/lib/api/types/booking";
import type { ChatStatus } from "@/lib/api/types/chat";
import type { Locale } from "@/lib/api/types/shared";

// How long an answer is kept: a Gemini key set on the API shows the chat
// within a minute, without asking the API on every page view.
const SECONDS = 60;

// Whether the API can answer the chat (it has a Gemini key). Off whenever
// the API is not configured or does not answer.
export async function chatEnabled(): Promise<boolean> {
  if (!apiConfigured()) return false;
  try {
    const status = await publicApi({ revalidate: SECONDS }).get<ChatStatus>(
      "/public/chat",
    );
    return status.enabled;
  } catch {
    return false;
  }
}

// The services the chat's booking form can request. Null when the API does
// not answer: the chat then sends the visitor to the booking page instead.
export async function chatServices(locale: Locale) {
  try {
    return await publicApi({
      revalidate: SECONDS,
    }).get<PublicBookableServiceList>("/public/booking/services", { locale });
  } catch {
    return null;
  }
}
