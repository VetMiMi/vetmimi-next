import { useTranslations } from "next-intl";
import { CheckCircle, HourglassMedium } from "@phosphor-icons/react";
import { usePracticeFormat } from "@/components/booking/practiceFormat";
import type { AppointmentRequestReceipt } from "@/lib/api/types/booking";
import { cardBox } from "./ChatCards";

// The steps the booking page's result lists, by status.
const NEXT_STEPS = {
  pending: ["review", "email", "join"],
  confirmed: ["email", "manage", "join"],
} as const;

// A stored appointment request, in the booking page's own words. It is
// drawn from the API's receipt, so it only ever follows a stored record.
export function ReceiptCard({
  receipt,
}: {
  receipt: AppointmentRequestReceipt;
}) {
  const t = useTranslations("book");
  const format = usePracticeFormat(receipt.timezone);
  const { status } = receipt;
  const Icon = status === "pending" ? HourglassMedium : CheckCircle;
  const steps =
    status === "pending"
      ? NEXT_STEPS.pending.map((step) => t(`result.next.pending.${step}`))
      : NEXT_STEPS.confirmed.map((step) => t(`result.next.confirmed.${step}`));
  return (
    <section
      aria-label={t(`result.${status}.title`)}
      className={`text-[0.88rem] text-ink ${cardBox}`}
    >
      <p
        className={`inline-flex items-center gap-1.5 rounded-pill px-3 py-1 text-[0.72rem] font-bold tracking-[0.08em] uppercase ${status === "pending" ? "bg-ochre/19 text-gold-text" : "bg-indigo/12 text-indigo"}`}
      >
        <Icon size={14} weight="bold" aria-hidden />
        {t(`result.${status}.badge`)}
      </p>
      <h3 className="mt-2 font-body text-[0.98rem] font-bold">
        {t(`result.${status}.title`)}
      </h3>
      <p className="mt-1">{t(`result.${status}.text`)}</p>
      <p className="mt-3 font-bold wrap-anywhere">
        {t("result.reference", { reference: receipt.reference })}
      </p>
      <p>{receipt.service.name}</p>
      <p>
        {t("step4.dateTimeValue", {
          dateTime: format.dateTime(receipt.startsAt),
          zone: format.zone(receipt.startsAt),
        })}
      </p>
      <p>
        {t("shared.minutes", { count: receipt.durationMinutes })}
        {" · "}
        {t(`formats.${receipt.format}`)}
      </p>
      <p className="mt-3 font-bold">{t("result.next.title")}</p>
      <ol className="mt-1 list-decimal pl-5">
        {steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
    </section>
  );
}
