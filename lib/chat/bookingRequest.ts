import type {
  DetailsErrors,
  Draft,
} from "../../app/[locale]/book/_components/bookingDraft.ts";
import type {
  AppointmentRequestCreate,
  PublicBookableService,
} from "../api/types/booking.ts";
import type { Locale, Slot } from "../api/types/shared.ts";

const DETAILS = ["name", "email", "phone", "note"] as const;

// The appointment request for the details typed into the chat's booking
// form and the time chosen there: the same body the booking page sends.
export function appointmentRequest(
  details: Draft,
  slot: Slot,
  service: PublicBookableService,
  locale: Locale,
): AppointmentRequestCreate {
  return {
    service: service.slug,
    startsAt: slot.startsAt,
    format: details.format || service.formats[0] || "online",
    locale,
    visitor: {
      name: details.name.trim(),
      email: details.email.trim(),
      phone: details.phone.trim() || undefined,
      note: details.note.trim() || undefined,
    },
    privacyAcknowledged: true,
    policyAcknowledged: true,
  };
}

// The form fields the API refused, from its pointers ("/visitor/email"),
// each with the message key of its own name, as the booking page shows them.
export function refusedFields(
  fieldErrors: Record<string, string>,
): DetailsErrors {
  const errors: DetailsErrors = {};
  for (const pointer of Object.keys(fieldErrors)) {
    const field = DETAILS.find((name) => pointer === `/visitor/${name}`);
    if (field) errors[field] = field;
  }
  return errors;
}
