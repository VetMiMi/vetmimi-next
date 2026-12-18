import { Fragment, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { Slot } from "@/lib/api/types/shared";
import type { Entry } from "@/lib/chat/conversation";
import { ChatCardView, CrisisPanel } from "./ChatCards";
import { ReceiptCard } from "./ReceiptCard";
import type { TimesCard } from "./booking";

const DOT_DELAYS = [
  "[animation-delay:0ms]",
  "[animation-delay:150ms]",
  "[animation-delay:300ms]",
];

// The welcome, then every message with what belongs under it.
export function ChatMessages({
  entries,
  waiting,
  onChoose,
  onTime,
  onNavigate,
}: {
  entries: Entry[];
  waiting: boolean;
  onChoose: (text: string) => void;
  onTime: (card: TimesCard, slot: Slot) => void;
  onNavigate: () => void;
}) {
  const t = useTranslations("chat");
  return (
    <>
      <Bubble from="assistant">{t("welcome")}</Bubble>
      {entries.length === 0 && (
        <Chips
          label={t("starters.label")}
          items={[
            t("starters.offer"),
            t("starters.book"),
            t("starters.online"),
          ]}
          onChoose={onChoose}
        />
      )}
      {entries.map((entry, i) => (
        <Fragment key={i}>
          <Bubble from={entry.role}>{entry.text}</Bubble>
          {entry.role === "assistant" && (
            <>
              {entry.crisis && <CrisisPanel />}
              {entry.receipt && <ReceiptCard receipt={entry.receipt} />}
              {entry.cards.map((card, j) => (
                <ChatCardView
                  key={j}
                  card={card}
                  onChoose={onChoose}
                  onTime={onTime}
                  onNavigate={onNavigate}
                />
              ))}
              {i === entries.length - 1 && !waiting && (
                <Chips
                  label={t("suggestions")}
                  items={entry.suggestions}
                  onChoose={onChoose}
                />
              )}
            </>
          )}
        </Fragment>
      ))}
      {waiting && (
        <p className="flex w-fit items-center gap-1.5 rounded-choice rounded-bl-small border border-card-border bg-white px-4 py-4">
          <span className="sr-only">{t("typing")}</span>
          {DOT_DELAYS.map((delay) => (
            <span
              key={delay}
              aria-hidden
              className={`size-1.5 animate-bounce rounded-pill bg-muted motion-reduce:animate-none ${delay}`}
            />
          ))}
        </p>
      )}
    </>
  );
}

function Bubble({
  from,
  children,
}: {
  from: "user" | "assistant";
  children: ReactNode;
}) {
  const t = useTranslations("chat.from");
  const tone =
    from === "user"
      ? "self-end rounded-br-small bg-indigo text-white"
      : "rounded-bl-small border border-card-border bg-white text-ink";
  return (
    <p
      className={`w-fit max-w-[85%] rounded-choice px-4 py-2.5 text-[0.92rem] leading-[1.55] wrap-break-word whitespace-pre-wrap ${tone}`}
    >
      <span className="sr-only">{t(from)} </span>
      {children}
    </p>
  );
}

// Questions the visitor can send with one tap.
function Chips({
  label,
  items,
  onChoose,
}: {
  label: string;
  items: string[];
  onChoose: (text: string) => void;
}) {
  if (items.length === 0) return null;
  return (
    <ul aria-label={label} className="flex flex-wrap gap-2">
      {items.map((item) => (
        <li key={item}>
          <button
            type="button"
            onClick={() => onChoose(item)}
            className="min-h-11 cursor-pointer rounded-pill border border-indigo bg-white px-4 py-2 text-left text-[0.85rem] text-indigo hover:bg-indigo/7"
          >
            {item}
          </button>
        </li>
      ))}
    </ul>
  );
}
