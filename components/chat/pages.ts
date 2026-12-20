import type { ChatPage } from "@/lib/api/types/chat";

// Where each page key the API may answer with lives on the site. Its label
// is chat.pages.<key> in the messages.
export const CHAT_PAGES: Record<ChatPage, string> = {
  book: "/book",
  services: "/services",
  contact: "/contact",
  about: "/about",
  mission: "/our-mission",
  "art-of-wellness": "/art-of-wellness",
  portfolio: "/portfolio",
  stories: "/stories",
  privacy: "/privacy",
};
