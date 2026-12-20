import { useTranslations } from "next-intl";
import {
  NOTE_MAX,
  type DetailsErrors,
  type DetailsField,
  type Draft,
} from "@/app/[locale]/book/_components/bookingDraft";
import {
  FieldError,
  inputClass,
  labelClass,
} from "@/app/[locale]/book/_components/fields";
import { Link } from "@/i18n/navigation";
import type { PublicBookableService } from "@/lib/api/types/booking";

const input = `${inputClass} focus:border-indigo focus:shadow-focus-input`;

export const FIELD_ORDER: DetailsField[] = [
  "name",
  "email",
  "phone",
  "note",
  "privacyAck",
  "policyAck",
];

// The booking page's details, with its labels, inputs and error words, laid
// out for the chat. Ids start with `id`, so both forms can be on one page.
export function BookingFields({
  id,
  service,
  draft,
  errors,
  onChange,
  onBlur,
}: {
  id: string;
  service: PublicBookableService;
  draft: Draft;
  // The errors to show, as message keys.
  errors: DetailsErrors;
  onChange: (patch: Partial<Draft>) => void;
  onBlur: (field: DetailsField) => void;
}) {
  const t = useTranslations("book");
  const tc = useTranslations("common");

  const field = (name: DetailsField, help?: string) => ({
    id: `${id}-${name}`,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby":
      [help, errors[name] && `${id}-${name}-error`].filter(Boolean).join(" ") ||
      undefined,
    onBlur: () => onBlur(name),
  });
  // Always in the page, so a screen reader announces an error as it appears.
  const errorFor = (name: DetailsField) => (
    <div role="alert">
      {errors[name] && (
        <FieldError id={`${id}-${name}-error`}>
          {t(`step3.errors.${errors[name]}`)}
        </FieldError>
      )}
    </div>
  );
  const required = (
    <span aria-hidden className="text-action">
      *
    </span>
  );
  const optional = (
    <span className="font-normal text-muted">{t("shared.optional")}</span>
  );

  return (
    <>
      <div className="mb-4">
        <label htmlFor={`${id}-name`} className={labelClass}>
          {t("step3.name.label")} {required}
        </label>
        <input
          {...field("name")}
          type="text"
          autoComplete="name"
          required
          value={draft.name}
          onChange={(e) => onChange({ name: e.target.value })}
          className={input}
        />
        {errorFor("name")}
      </div>

      <div className="mb-4">
        <label htmlFor={`${id}-email`} className={labelClass}>
          {t("step3.email.label")} {required}
        </label>
        <input
          {...field("email")}
          type="email"
          autoComplete="email"
          required
          value={draft.email}
          onChange={(e) => onChange({ email: e.target.value })}
          className={input}
        />
        {errorFor("email")}
      </div>

      <div className="mb-4">
        <label htmlFor={`${id}-phone`} className={labelClass}>
          {t("step3.phone.label")} {optional}
        </label>
        <input
          {...field("phone")}
          type="tel"
          autoComplete="tel"
          value={draft.phone}
          onChange={(e) => onChange({ phone: e.target.value })}
          className={input}
        />
        {errorFor("phone")}
      </div>

      {service.formats.length > 1 && (
        <fieldset className="mb-4">
          <legend className={labelClass}>{t("step3.format.label")}</legend>
          {service.formats.map((f) => (
            <label
              key={f}
              className="mr-6 inline-flex min-h-11 cursor-pointer items-center gap-2 text-[0.92rem] text-ink"
            >
              <input
                type="radio"
                name={`${id}-format`}
                checked={draft.format === f}
                onChange={() => onChange({ format: f })}
                className="accent-indigo"
              />
              {t(`formats.${f}`)}
            </label>
          ))}
        </fieldset>
      )}

      <div className="mb-4">
        <label htmlFor={`${id}-note`} className={labelClass}>
          {t("step3.note.label")} {optional}
        </label>
        <p
          id={`${id}-note-help`}
          className="mb-2 text-[0.82rem] leading-[1.6] text-muted"
        >
          {t("step3.note.help")}
        </p>
        <textarea
          {...field("note", `${id}-note-help ${id}-note-count`)}
          value={draft.note}
          onChange={(e) => onChange({ note: e.target.value })}
          rows={3}
          className={`${input} resize-y`}
        />
        <p
          id={`${id}-note-count`}
          className={`text-right text-[0.78rem] ${draft.note.length > NOTE_MAX ? "text-action" : "text-muted"}`}
        >
          {t("step3.note.count", { count: draft.note.length, max: NOTE_MAX })}
        </p>
        {errorFor("note")}
      </div>

      {(["privacyAck", "policyAck"] as const).map((ack) => (
        <div key={ack} className="mb-3">
          <label className="flex min-h-11 cursor-pointer items-start gap-3">
            <input
              {...field(ack)}
              type="checkbox"
              required
              checked={draft[ack]}
              onChange={(e) => onChange({ [ack]: e.target.checked })}
              className="mt-1 size-4 shrink-0 accent-indigo"
            />
            <span className="text-[0.875rem] leading-[1.6] text-ink">
              {t.rich(`step3.${ack}`, {
                link: (chunks) => (
                  // A new tab, so reading the policy never loses the form.
                  <Link
                    href={ack === "privacyAck" ? "/privacy" : "/booking-policy"}
                    target="_blank"
                    rel="noopener"
                    className="font-semibold text-label underline underline-offset-2"
                  >
                    {chunks}
                    <span className="sr-only"> {tc("newTab")}</span>
                  </Link>
                ),
              })}{" "}
              {required}
            </span>
          </label>
          {errorFor(ack)}
        </div>
      ))}
    </>
  );
}
