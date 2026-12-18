import { getLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { chatEnabled, chatServices } from "@/lib/chat/status";
import { issueFormToken } from "@/lib/spam";
import { ChatWidget } from "./ChatWidget";

// The chat is on the page only while the API can answer it.
export async function Chat() {
  if (!(await chatEnabled())) return null;
  const locale = (await getLocale()) as Locale;
  return (
    <ChatWidget
      services={await chatServices(locale)}
      formToken={issueFormToken("booking")}
    />
  );
}
