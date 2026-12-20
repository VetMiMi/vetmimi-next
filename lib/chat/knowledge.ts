import { loadMessages } from "../../i18n/messages.ts";
import type { Locale } from "../api/types/shared.ts";

// What the chatbot may answer from: the site's own words, so it says only
// what the pages already say. The areas a visitor asks about are read
// whole; from the booking flow, only how a request works and that the
// practice is not a crisis service. The rest of it is buttons and errors.

const AREAS = [
  "services",
  "home",
  "about",
  "mission",
  "artOfWellness",
  "contact",
];
const BOOKING_PARTS = ["metadata", "boundary"];
// The API's limit for the text.
const MAX_CHARACTERS = 40_000;

type Messages = { [key: string]: string | Messages };

// The text of a message tree, one value per line. Left out: image
// descriptions, the enquiry form's labels and errors, link labels (they end
// in an arrow) and templates with a {placeholder}.
function lines(key: string, value: string | Messages): string[] {
  if (/alt$/i.test(key) || key === "form") return [];
  if (typeof value !== "string") {
    return Object.entries(value).flatMap(([k, v]) => lines(k, v));
  }
  if (value.includes("{") || /^←|[→↗↓]$/.test(value)) return [];
  return [value.replace(/<[^>]+>/g, "")];
}

export function buildKnowledge(messages: Messages): string {
  const booking = (messages.book ?? {}) as Messages;
  const sections = [
    ...AREAS.map((area) => [area, messages[area] ?? {}] as const),
    ...BOOKING_PARTS.map((part) => [part, booking[part] ?? {}] as const),
  ];
  const text = sections.flatMap(([key, value]) => lines(key, value)).join("\n");
  if (text.length <= MAX_CHARACTERS) return text;
  return text.slice(0, text.lastIndexOf("\n", MAX_CHARACTERS));
}

const built = new Map<Locale, Promise<string>>();

// Built once per language and kept: the messages only change with a deploy.
export function knowledgeFor(locale: Locale): Promise<string> {
  let text = built.get(locale);
  if (!text) {
    text = loadMessages(locale).then(buildKnowledge);
    built.set(locale, text);
  }
  return text;
}
