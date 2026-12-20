import type { AppointmentRequestReceipt } from "../api/types/booking.ts";
import type { ChatCard, ChatMessage } from "../api/types/chat.ts";

// One bubble. An assistant entry keeps what was shown under it, so the
// cards are still there after the visitor moves to another page. `receipt`
// is the result of a booking request sent from the chat's own form: what
// the API answered, never what the visitor typed.
export type AssistantEntry = {
  role: "assistant";
  text: string;
  crisis: boolean;
  cards: ChatCard[];
  suggestions: string[];
  receipt?: AppointmentRequestReceipt;
};

export type Entry = { role: "user"; text: string } | AssistantEntry;

// What the API accepts in one request.
const MAX_MESSAGES = 20;
const MAX_CHARACTERS = 1000;

// In sessionStorage, so it is gone when the tab closes. Nothing is kept on
// the server.
const KEY = "vetmimi.chat";

// The line the chat adds itself once a booking request is stored. It is
// built in the browser from fixed words and the API's receipt, so the
// booking form's contents never enter the conversation.
export function receiptEntry(
  text: string,
  receipt: AppointmentRequestReceipt,
): AssistantEntry {
  return {
    role: "assistant",
    text,
    crisis: false,
    cards: [],
    suggestions: [],
    receipt,
  };
}

// All that is sent to the assistant: who said what, the last few messages.
// Cards and receipts stay in the browser. The chat's own line after a
// reply joins it, so the two speakers always take turns.
export function chatMessages(entries: Entry[]): ChatMessage[] {
  const messages: ChatMessage[] = [];
  for (const { role, text } of entries) {
    const last = messages.at(-1);
    if (last?.role === role) last.text += `\n${text}`;
    else messages.push({ role, text });
  }
  return messages
    .slice(-MAX_MESSAGES)
    .map(({ role, text }) => ({ role, text: text.slice(0, MAX_CHARACTERS) }));
}

// Storage can be missing or full (private windows); the chat then simply
// forgets when the page changes.
export function loadConversation(): Entry[] {
  try {
    const saved = sessionStorage.getItem(KEY);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
}

export function saveConversation(entries: Entry[]) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(entries));
  } catch {}
}
