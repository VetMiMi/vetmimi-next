import { useEffect, useId, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CircleNotch } from "@phosphor-icons/react";
import { requestAppointment } from "@/app/[locale]/book/actions";
import { Notice } from "@/app/[locale]/book/_components/Notice";
import type { SendState } from "@/app/[locale]/book/_components/ReviewStep";
import {
  checkDetails,
  type DetailsErrors,
  type DetailsField,
  type Draft,
} from "@/app/[locale]/book/_components/bookingDraft";
import { usePracticeFormat } from "@/components/booking/practiceFormat";
import { Btn } from "@/components/ui/Button";
import { FormTrap } from "@/components/ui/FormTrap";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import type { AppointmentRequestReceipt } from "@/lib/api/types/booking";
import type { Slot } from "@/lib/api/types/shared";
import { appointmentRequest, refusedFields } from "@/lib/chat/bookingRequest";
import { groupSlotsByDay } from "@/lib/time";
import { BookingFields, FIELD_ORDER } from "./BookingFields";
import { cardBox, cardLink, TimeChips } from "./ChatCards";
import type { ChatBooking } from "./booking";

type Props = {
  booking: ChatBooking;
  // The practice confirms bookings at once instead of reviewing requests.
  instantMode: boolean;
  formToken: string;
  onChange: (booking: ChatBooking | null) => void;
  onSent: (receipt: AppointmentRequestReceipt) => void;
  onNavigate: () => void;
};

const heading =
  "font-body text-[0.98rem] font-bold text-ink outline-none wrap-anywhere";

// An appointment request made inside the chat: the booking page's details
// step and its send, in one card. What is typed here goes to the booking
// API only, never to the assistant.
export function BookingCard(props: Props) {
  const { booking, onChange, onNavigate } = props;
  const t = useTranslations("chat.booking");
  const { service, draft } = booking;
  return (
    <section aria-label={t("label")} className={cardBox}>
      {draft.slot ? (
        <BookingForm key={draft.slot.startsAt} {...props} slot={draft.slot} />
      ) : (
        <TimeChoice booking={booking} onChange={onChange} />
      )}
      <Link
        href={{ pathname: "/book", query: { service: service.slug } }}
        onClick={onNavigate}
        className={cardLink}
      >
        {t("fullPage")}
      </Link>
    </section>
  );
}

// Shown after "Change time", and when the chosen time was taken meanwhile.
function TimeChoice({
  booking,
  onChange,
}: Pick<Props, "booking" | "onChange">) {
  const t = useTranslations("chat.booking");
  const book = useTranslations("book.step2");
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => title.current?.focus(), []);
  const { draft, lost } = booking;
  return (
    <>
      <h3 ref={title} tabIndex={-1} className={heading}>
        {booking.service.name}
      </h3>
      {lost ? (
        <div className="mt-2">
          <Notice tone="coral" role="alert">
            {book(lost)}
          </Notice>
        </div>
      ) : (
        <p className="mt-1 text-[0.85rem] text-muted">{t("chooseTime")}</p>
      )}
      <TimeChips
        days={booking.days}
        timezone={booking.timezone}
        onChoose={(slot) =>
          onChange({
            ...booking,
            lost: undefined,
            draft: { ...draft, slot, idempotencyKey: crypto.randomUUID() },
          })
        }
      />
      <button
        type="button"
        onClick={() => onChange(null)}
        className={`mt-2 mr-5 ${cardLink}`}
      >
        {t("dismiss")}
      </button>
    </>
  );
}

function BookingForm({
  booking,
  slot,
  instantMode,
  formToken,
  onChange,
  onSent,
}: Props & { slot: Slot }) {
  const t = useTranslations("book");
  const locale = useLocale() as Locale;
  const { service, timezone, draft } = booking;
  const format = usePracticeFormat(timezone);
  const id = useId();
  const [touched, setTouched] = useState<Set<DetailsField>>(() => new Set());
  // Fields the API sent back, until the visitor changes something.
  const [refused, setRefused] = useState<DetailsErrors>({});
  const [send, setSend] = useState<SendState>({ status: "idle" });
  const [honeypot, setHoneypot] = useState("");
  const sending = useRef(false);
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => title.current?.focus(), []);

  const shownFormat = draft.format || service.formats[0] || "online";
  const errors = { ...refused, ...checkDetails(draft) };
  const shown = Object.fromEntries(
    FIELD_ORDER.filter((f) => touched.has(f)).map((f) => [f, errors[f]]),
  );
  const update = (patch: Partial<Draft>) => {
    setRefused({});
    onChange({ ...booking, draft: { ...draft, ...patch } });
  };
  const showErrors = (found: DetailsErrors) => {
    setTouched(new Set(FIELD_ORDER));
    const first = FIELD_ORDER.find((f) => found[f]);
    document.getElementById(`${id}-${first}`)?.focus();
  };

  // One key per chosen time, reused by every retry, so a double click or a
  // retry after a lost answer never stores a second request.
  const submit = async (key = draft.idempotencyKey, retried = false) => {
    if (sending.current) return;
    if (FIELD_ORDER.some((f) => errors[f])) return showErrors(errors);
    sending.current = true;
    setSend({ status: "sending" });
    const outcome = await requestAppointment({
      request: appointmentRequest(draft, slot, service, locale),
      idempotencyKey: key,
      formToken,
      honeypot,
    }).catch(() => null);
    // Stays locked once stored: the card is replaced by the receipt.
    if (outcome?.ok) return onSent(outcome.receipt);
    sending.current = false;
    switch (outcome?.code) {
      case "slot_unavailable":
      case "outside_booking_window":
        return onChange({
          ...booking,
          days: [...groupSlotsByDay(outcome.alternatives, timezone)].map(
            ([date, slots]) => ({ date, slots }),
          ),
          lost:
            outcome.code === "slot_unavailable" ? "timeLost" : "outsideWindow",
          draft: { ...draft, slot: null, idempotencyKey: "" },
        });
      case "idempotency_key_reused": {
        // The details changed since the last try: one fresh key, one more
        // attempt.
        if (retried) break;
        const fresh = crypto.randomUUID();
        onChange({ ...booking, draft: { ...draft, idempotencyKey: fresh } });
        return submit(fresh, true);
      }
      case "rate_limited":
        return setSend({
          status: "rateLimited",
          retryAfterSeconds: outcome.retryAfterSeconds,
        });
    }
    const fields = refusedFields(outcome?.fieldErrors ?? {});
    setSend({ status: Object.keys(fields).length > 0 ? "idle" : "failed" });
    if (Object.keys(fields).length > 0) {
      setRefused(fields);
      showErrors(fields);
    }
  };

  const isSending = send.status === "sending";
  const instant = instantMode && service.bookingAction === "book";
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <h3 ref={title} tabIndex={-1} className={heading}>
        {service.name}
      </h3>
      <p className="mt-1 text-[0.88rem] text-ink">
        {t("step4.dateTimeValue", {
          dateTime: format.dateTime(slot.startsAt),
          zone: format.zone(slot.startsAt),
        })}
      </p>
      <p className="text-[0.88rem] text-ink">
        {t("shared.minutes", { count: service.durationMinutes })}
        {service.formats.length < 2 && ` · ${t(`formats.${shownFormat}`)}`}
      </p>
      <button
        type="button"
        disabled={isSending}
        onClick={() =>
          onChange({
            ...booking,
            lost: undefined,
            draft: { ...draft, slot: null, idempotencyKey: "" },
          })
        }
        className={`mb-3 ${cardLink}`}
      >
        {t("step4.failed.changeTime")}
      </button>

      <BookingFields
        id={id}
        service={service}
        draft={{ ...draft, format: shownFormat }}
        errors={shown}
        onChange={update}
        onBlur={(f) => setTouched((all) => new Set(all).add(f))}
      />
      <FormTrap
        label={t("shared.honeypot")}
        value={honeypot}
        onChange={setHoneypot}
      />

      <p className="mb-3 text-[0.82rem] leading-[1.6] text-ink">
        {t.rich(instant ? "step4.noticeInstant" : "step4.notice", {
          strong: (chunks) => <strong>{chunks}</strong>,
        })}
      </p>
      {send.status === "failed" && (
        <Notice tone="coral" role="alert">
          <strong>{t("step4.failed.title")}</strong> {t("step4.failed.text")}
        </Notice>
      )}
      {send.status === "rateLimited" && (
        <Notice tone="coral" role="alert">
          {send.retryAfterSeconds
            ? t("step4.rateLimitedFor", {
                minutes: Math.ceil(send.retryAfterSeconds / 60),
              })
            : t("step4.rateLimited")}
        </Notice>
      )}
      <Btn type="submit" disabled={isSending} className="w-full text-center">
        {isSending ? (
          <span className="inline-flex items-center gap-2">
            <CircleNotch
              size={16}
              className="motion-safe:animate-spin"
              aria-hidden
            />
            {t("step4.submitting")}
          </span>
        ) : instant ? (
          t("step4.submitInstant")
        ) : (
          t("step4.submit")
        )}
      </Btn>
      <p role="status" className="sr-only">
        {isSending ? t("step4.submitting") : ""}
      </p>
    </form>
  );
}
