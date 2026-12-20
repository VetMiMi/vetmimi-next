import {
  EMPTY_DRAFT,
  type Draft,
} from "@/app/[locale]/book/_components/bookingDraft";
import type { PublicBookableService } from "@/lib/api/types/booking";
import type { ChatCard } from "@/lib/api/types/chat";
import type { Slot, SlotDay } from "@/lib/api/types/shared";

export type TimesCard = Extract<ChatCard, { type: "times" }>;

// The appointment request being filled in inside the chat. It is held in
// memory only: never in the conversation, which is stored and sent to the
// assistant.
export type ChatBooking = {
  service: PublicBookableService;
  timezone: string;
  // The times to choose from while draft.slot is empty.
  days: SlotDay[];
  // Why the chosen time was taken away, as a key under book.step2.
  lost?: "timeLost" | "outsideWindow";
  draft: Draft;
};

// A time tapped in a times card. What was already typed is kept, and each
// chosen time is a new submission with its own idempotency key.
export function bookingAt(
  previous: ChatBooking | null,
  service: PublicBookableService,
  { timezone, days }: Pick<ChatBooking, "timezone" | "days">,
  slot: Slot,
): ChatBooking {
  const sameService = previous?.service.slug === service.slug;
  return {
    service,
    timezone,
    days,
    draft: {
      ...(previous?.draft ?? EMPTY_DRAFT),
      service: service.slug,
      slot,
      format: sameService ? previous.draft.format : "",
      idempotencyKey: crypto.randomUUID(),
    },
  };
}
