import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { useTranslations } from "next-intl";
import { PaperPlaneRight, X } from "@phosphor-icons/react";
import { Link, useRouter } from "@/i18n/navigation";
import type {
  AppointmentRequestReceipt,
  PublicBookableServiceList,
} from "@/lib/api/types/booking";
import type { Slot } from "@/lib/api/types/shared";
import { receiptEntry } from "@/lib/chat/conversation";
import { BookingCard } from "./BookingCard";
import { ChatMessages } from "./ChatMessages";
import { bookingAt, type ChatBooking, type TimesCard } from "./booking";
import { useChat } from "./useChat";

const MAX_CHARACTERS = 1000;

// A full-height sheet on a phone, a card above the launcher from 640px up.
export function ChatPanel({
  services,
  formToken,
  booking,
  onBooking,
  onClose,
}: {
  services: PublicBookableServiceList | null;
  formToken: string;
  booking: ChatBooking | null;
  onBooking: (booking: ChatBooking | null) => void;
  onClose: () => void;
}) {
  const t = useTranslations("chat");
  const book = useTranslations("book.result");
  const router = useRouter();
  const { entries, waiting, problem, latest, send, add, startOver } = useChat();
  const [typed, setTyped] = useState("");
  const titleId = useId();
  const input = useRef<HTMLTextAreaElement>(null);
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => input.current?.focus(), []);

  // The newest message stays in view.
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [entries, waiting, problem]);

  // Text that got no answer goes back into the box, so nothing is lost.
  const sendTyped = async () => {
    const message = typed.trim();
    if (!message || waiting) return;
    setTyped("");
    const answered = await send(message);
    if (!answered) setTyped(message);
  };
  // The tapped chip goes away, so the list takes the focus it held.
  const choose = (text: string) => {
    if (waiting) return;
    list.current?.focus();
    void send(text);
  };
  // Enter sends, unless it is choosing a word in a Burmese keyboard.
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
    e.preventDefault();
    void sendTyped();
  };

  // A tapped time opens the booking form here. Without the service's
  // details (the API did not answer, or booking is paused) the booking page
  // takes over and explains.
  const chooseTime = (card: TimesCard, slot: Slot) => {
    const service =
      services?.bookingEnabled &&
      services.items.find((s) => s.slug === card.service.slug);
    if (service) return onBooking(bookingAt(booking, service, card, slot));
    onClose();
    router.push({ pathname: "/book", query: { service: card.service.slug } });
  };
  // The line added here is fixed words: nothing from the form goes into the
  // conversation.
  const sent = (receipt: AppointmentRequestReceipt) => {
    onBooking(null);
    add(receiptEntry(t("booking.sent"), receipt));
    input.current?.focus();
  };

  return (
    <section
      role="dialog"
      aria-labelledby={titleId}
      className="fixed inset-0 z-400 flex flex-col bg-canvas transition-[opacity,translate] duration-200 ease-out motion-reduce:transition-none sm:inset-auto sm:right-7 sm:bottom-[6.25rem] sm:h-[min(600px,calc(100dvh-8rem))] sm:w-[380px] sm:overflow-hidden sm:rounded-card sm:border sm:border-card-border sm:shadow-lifted starting:translate-y-3 starting:opacity-0"
    >
      <header className="flex items-center gap-2 border-b border-divider bg-raised py-3 pr-2 pl-4">
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="text-[1.2rem] text-ink">
            {t("title")}
          </h2>
          <p className="text-[0.7rem] font-semibold tracking-[0.08em] text-label uppercase">
            {t("badge")}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            startOver();
            onBooking(null);
            input.current?.focus();
          }}
          disabled={waiting || (entries.length === 0 && !booking)}
          className="min-h-11 cursor-pointer px-2 text-[0.82rem] font-semibold text-muted underline underline-offset-2 disabled:cursor-default disabled:opacity-50"
        >
          {t("startOver")}
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label={t("close")}
          className="flex size-11 cursor-pointer items-center justify-center rounded-pill text-ink"
        >
          <X size={20} weight="bold" aria-hidden />
        </button>
      </header>

      <div
        ref={list}
        tabIndex={-1}
        className="relative flex flex-1 flex-col gap-3 overflow-y-auto overscroll-contain p-4 outline-none *:shrink-0"
      >
        <ChatMessages
          entries={entries}
          waiting={waiting}
          onChoose={choose}
          onTime={chooseTime}
          onNavigate={onClose}
        />
        {booking && (
          <BookingCard
            booking={booking}
            instantMode={services?.bookingMode === "instant"}
            formToken={formToken}
            onChange={onBooking}
            onSent={sent}
            onNavigate={onClose}
          />
        )}
      </div>
      <p role="status" className="sr-only">
        {latest?.text}
        {latest?.crisis &&
          ` ${t("crisis.emergency")} ${t("crisis.lifeline")} ${t("crisis.elsewhere")}`}
        {latest?.receipt &&
          ` ${book("reference", { reference: latest.receipt.reference })}`}
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendTyped();
        }}
        className="border-t border-divider bg-raised px-4 pt-3 pb-3"
      >
        {problem && (
          <p role="alert" className="mb-2 text-[0.85rem] text-ink">
            {problem === "rateLimited"
              ? t("errors.rateLimited")
              : t.rich("errors.failed", {
                  link: (chunks) => (
                    <Link
                      href="/contact"
                      onClick={onClose}
                      className="font-semibold text-label underline underline-offset-2"
                    >
                      {chunks}
                    </Link>
                  ),
                })}
          </p>
        )}
        <div className="flex items-end gap-2">
          <textarea
            ref={input}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            onKeyDown={onKeyDown}
            rows={1}
            maxLength={MAX_CHARACTERS}
            aria-label={t("input.label")}
            placeholder={t("input.placeholder")}
            className="field-sizing-content max-h-32 min-h-11 flex-1 resize-none rounded-control border border-input-border bg-white px-3 py-2.5 text-[1rem] leading-[1.5] text-ink outline-none placeholder:text-muted focus:border-rose focus:shadow-focus-input"
          />
          <button
            type="submit"
            disabled={!typed.trim() || waiting}
            aria-label={t("input.send")}
            className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-pill bg-action text-white hover:bg-action-hover disabled:cursor-default disabled:opacity-50"
          >
            <PaperPlaneRight size={20} weight="fill" aria-hidden />
          </button>
        </div>
        <p className="mt-2 text-[0.72rem] leading-[1.45] text-muted">
          {t("notice")}
        </p>
      </form>
    </section>
  );
}
