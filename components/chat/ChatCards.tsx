import { useTranslations } from "next-intl";
import { ArrowRight } from "@phosphor-icons/react";
import { usePracticeFormat } from "@/components/booking/practiceFormat";
import { Link } from "@/i18n/navigation";
import type { ChatCard } from "@/lib/api/types/chat";
import type { Slot, SlotDay } from "@/lib/api/types/shared";
import type { TimesCard } from "./booking";
import { CHAT_PAGES } from "./pages";

type ServicesCard = Extract<ChatCard, { type: "services" }>;

export const cardBox = "rounded-inner border border-card-border bg-raised p-3";
export const cardLink =
  "inline-flex min-h-11 cursor-pointer items-center text-[0.85rem] font-semibold text-label underline underline-offset-2";
const choice =
  "min-h-11 cursor-pointer border border-input-border bg-white text-ink hover:border-indigo";

// Real data under a reply: the API filled every card, the model only chose
// which to show.
export function ChatCardView({
  card,
  onChoose,
  onTime,
  onNavigate,
}: {
  card: ChatCard;
  onChoose: (text: string) => void;
  onTime: (card: TimesCard, slot: Slot) => void;
  onNavigate: () => void;
}) {
  const t = useTranslations("chat");
  switch (card.type) {
    case "services":
      return <Services card={card} onChoose={onChoose} />;
    case "times":
      return (
        <section
          aria-label={t("times.label", { service: card.service.name })}
          className={cardBox}
        >
          <h3 className="font-body text-[0.92rem] font-semibold text-ink">
            {card.service.name}
          </h3>
          <TimeChips
            days={card.days}
            timezone={card.timezone}
            onChoose={(slot) => onTime(card, slot)}
          />
          <Link
            href={{ pathname: "/book", query: { service: card.service.slug } }}
            onClick={onNavigate}
            className={`mt-2 ${cardLink}`}
          >
            {t("times.all")}
          </Link>
        </section>
      );
    case "article":
      return (
        <LinkCard
          href={`/stories/${card.slug}`}
          label={t("article")}
          title={card.title}
          onNavigate={onNavigate}
        />
      );
    case "page":
      // A key from a newer API than this build has no page here.
      return CHAT_PAGES[card.page] ? (
        <LinkCard
          href={CHAT_PAGES[card.page]}
          title={t(`pages.${card.page}`)}
          onNavigate={onNavigate}
        />
      ) : null;
  }
}

// Choosing a service is the visitor's next message.
function Services({
  card: { services },
  onChoose,
}: {
  card: ServicesCard;
  onChoose: (text: string) => void;
}) {
  const t = useTranslations("chat.services");
  const book = useTranslations("book");
  return (
    <ul aria-label={t("label")} className="flex flex-col gap-2">
      {services.map((service) => (
        <li key={service.slug}>
          <button
            type="button"
            onClick={() => onChoose(t("choose", { name: service.name }))}
            className={`flex w-full flex-col items-start rounded-inner px-4 py-2.5 text-left ${choice}`}
          >
            <span className="text-[0.92rem] font-semibold">{service.name}</span>
            <span className="text-[0.8rem] text-muted">
              {book("shared.minutes", { count: service.durationMinutes })}
              {" · "}
              {service.formats.map((f) => book(`formats.${f}`)).join(" / ")}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

// Each day as a long date in the practice's timezone, its times as chips.
export function TimeChips({
  days,
  timezone,
  onChoose,
}: {
  days: SlotDay[];
  timezone: string;
  onChoose: (slot: Slot) => void;
}) {
  const t = useTranslations("chat.times");
  const format = usePracticeFormat(timezone);
  const open = days.filter((day) => day.slots.length > 0);
  if (open.length === 0) {
    return <p className="mt-1 text-[0.85rem] text-muted">{t("none")}</p>;
  }
  return open.map((day) => (
    <div key={day.date} className="mt-3">
      <p className="text-[0.8rem] font-semibold text-muted">
        {t("day", {
          date: format.date(day.date),
          zone: format.zone(day.slots[0].startsAt),
        })}
      </p>
      <div className="mt-1.5 flex flex-wrap gap-2">
        {day.slots.map((slot) => (
          <button
            key={slot.startsAt}
            type="button"
            aria-label={`${format.dateTime(slot.startsAt)} ${format.zone(slot.startsAt)}`}
            onClick={() => onChoose(slot)}
            className={`rounded-cell px-4 py-2 text-[0.9rem] ${choice}`}
          >
            {format.time(slot.startsAt)}
          </button>
        ))}
      </div>
    </div>
  ));
}

function LinkCard({
  href,
  label,
  title,
  onNavigate,
}: {
  href: string;
  label?: string;
  title: string;
  onNavigate: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      className={`flex min-h-11 items-center justify-between gap-3 text-ink no-underline hover:border-indigo ${cardBox}`}
    >
      <span>
        {label && (
          <span className="block text-[0.7rem] font-semibold tracking-[0.08em] text-label uppercase">
            {label}
          </span>
        )}
        <span className="text-[0.92rem] font-semibold">{title}</span>
      </span>
      <ArrowRight size={18} aria-hidden className="shrink-0 text-label" />
    </Link>
  );
}

// Shown instead of cards when the assistant thinks someone may be at risk.
export function CrisisPanel() {
  const t = useTranslations("chat.crisis");
  return (
    <section
      aria-label={t("title")}
      className="rounded-inner border border-coral/40 bg-coral/8 p-4 text-ink"
    >
      <h3 className="font-body text-[0.95rem] font-bold">{t("title")}</h3>
      <p className="mt-1.5 text-[0.9rem]">{t("emergency")}</p>
      <p className="mt-1.5 text-[0.9rem]">{t("lifeline")}</p>
      <p className="mt-1.5 text-[0.9rem]">{t("elsewhere")}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <a
          href="tel:000"
          className="inline-flex min-h-11 items-center rounded-pill border-2 border-action bg-action px-5 text-[0.9rem] font-bold text-white no-underline"
        >
          {t("callEmergency")}
        </a>
        <a
          href="tel:131114"
          className="inline-flex min-h-11 items-center rounded-pill border-2 border-action px-5 text-[0.9rem] font-bold text-action no-underline"
        >
          {t("callLifeline")}
        </a>
      </div>
    </section>
  );
}
