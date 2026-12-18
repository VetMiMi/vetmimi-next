import type { PublicBookableService, PublicServiceRef } from "./booking.ts";
import type { Locale, SlotDay } from "./shared.ts";

// The website chatbot (POST /public/chat). The model picks what to show and
// the API fills it, so every card holds real data.

export type ChatStatus = { enabled: boolean };

export type ChatMessage = { role: "user" | "assistant"; text: string };

// `knowledge` is the site's own text, added by Next's server.
export type ChatRequest = {
  locale: Locale;
  messages: ChatMessage[];
  knowledge: string;
};

export type ChatPage =
  | "book"
  | "services"
  | "contact"
  | "about"
  | "mission"
  | "art-of-wellness"
  | "portfolio"
  | "stories"
  | "privacy";

export type ChatCard =
  | { type: "services"; services: PublicBookableService[] }
  | {
      type: "times";
      service: PublicServiceRef;
      timezone: string;
      days: SlotDay[];
    }
  | { type: "article"; slug: string; title: string }
  | { type: "page"; page: ChatPage };

// When `crisis` is true there are no cards and no suggestions: the site
// shows the crisis contacts instead.
export type ChatReply = {
  reply: string;
  crisis: boolean;
  suggestions: string[];
  cards: ChatCard[];
};
