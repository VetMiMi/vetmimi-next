import { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import type { ChatReply } from "@/lib/api/types/chat";
import {
  chatMessages,
  loadConversation,
  saveConversation,
  type AssistantEntry,
  type Entry,
} from "@/lib/chat/conversation";

export type ChatProblem = "rateLimited" | "failed";

async function ask(
  locale: string,
  entries: Entry[],
): Promise<AssistantEntry | ChatProblem> {
  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ locale, messages: chatMessages(entries) }),
    });
    if (!response.ok) {
      const problem = await response.json().catch(() => null);
      return problem?.code === "rate_limited" ? "rateLimited" : "failed";
    }
    const reply: ChatReply = await response.json();
    return {
      role: "assistant",
      text: reply.reply,
      crisis: reply.crisis,
      cards: reply.cards,
      suggestions: reply.suggestions,
    };
  } catch {
    return "failed";
  }
}

// The conversation of this tab. The panel that uses it only exists in the
// browser, so the saved conversation can be read as it mounts.
export function useChat() {
  const locale = useLocale();
  const [entries, setEntries] = useState(loadConversation);
  const [waiting, setWaiting] = useState(false);
  const [problem, setProblem] = useState<ChatProblem | null>(null);
  // What arrived while the panel was open, for screen readers.
  const [latest, setLatest] = useState<AssistantEntry | null>(null);

  // A question is stored once it has its answer.
  useEffect(() => {
    if (!waiting) saveConversation(entries);
  }, [entries, waiting]);

  const add = (entry: AssistantEntry) => {
    setEntries((all) => [...all, entry]);
    setLatest(entry);
  };

  // False when no answer came: the message is taken back out of the
  // conversation, and the caller keeps what the visitor typed.
  const send = async (text: string) => {
    const question: Entry = { role: "user", text };
    const asked = [...entries, question];
    setEntries(asked);
    setProblem(null);
    setWaiting(true);
    const reply = await ask(locale, asked);
    setWaiting(false);
    if (typeof reply === "string") {
      setEntries((all) => all.filter((entry) => entry !== question));
      setProblem(reply);
      return false;
    }
    add(reply);
    return true;
  };

  const startOver = () => {
    setEntries([]);
    setProblem(null);
    setLatest(null);
  };

  return { entries, waiting, problem, latest, send, add, startOver };
}
