import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { EMPTY_DRAFT } from "../../app/[locale]/book/_components/bookingDraft.ts";
import { appointmentRequest } from "./bookingRequest.ts";
import { chatMessages, receiptEntry, type Entry } from "./conversation.ts";

const slot = {
  startsAt: "2026-10-12T23:00:00Z",
  endsAt: "2026-10-13T00:00:00Z",
};
const service = {
  slug: "individual-art-therapy",
  name: "Individual Art Therapy",
  bookingAction: "request" as const,
  durationMinutes: 60,
  formats: ["online" as const],
};
const details = {
  ...EMPTY_DRAFT,
  name: "Thandar Visitor",
  email: "thandar@example.com",
  phone: "+61 400 000 000",
  note: "Quiet room please",
};

describe("chat conversation", () => {
  // A booking made in the chat: the request goes to the booking API, and
  // only its receipt comes back into the conversation.
  const request = appointmentRequest(details, slot, service, "en");
  const receipt = {
    reference: "VM-7K2Q9D",
    status: "pending" as const,
    service: { slug: service.slug, name: service.name },
    startsAt: request.startsAt,
    endsAt: slot.endsAt,
    durationMinutes: 60,
    timezone: "Australia/Sydney",
    format: request.format,
  };
  const entries: Entry[] = [
    { role: "user", text: "Help me book a session" },
    {
      role: "assistant",
      text: "Here are the free times.",
      crisis: false,
      suggestions: [],
      cards: [
        {
          type: "times",
          service: receipt.service,
          timezone: receipt.timezone,
          days: [{ date: "2026-10-13", slots: [slot] }],
        },
      ],
    },
    receiptEntry("Your appointment request was sent.", receipt),
    { role: "user", text: "Thank you" },
  ];

  it("sends the assistant only who said what", () => {
    assert.deepEqual(chatMessages(entries), [
      { role: "user", text: "Help me book a session" },
      {
        role: "assistant",
        text: "Here are the free times.\nYour appointment request was sent.",
      },
      { role: "user", text: "Thank you" },
    ]);
  });

  it("never holds what was typed into the booking form", () => {
    const sent = JSON.stringify(chatMessages(entries));
    const stored = JSON.stringify(entries);
    for (const typed of Object.values(request.visitor)) {
      assert.ok(!sent.includes(typed), `sent to the chat: ${typed}`);
      assert.ok(!stored.includes(typed), `stored: ${typed}`);
    }
    assert.ok(!sent.includes(receipt.reference));
  });

  it("sends the last 20 messages, each cut to 1,000 characters", () => {
    const long: Entry[] = Array.from({ length: 25 }, (_, i) => ({
      role: i % 2 ? "user" : "assistant",
      text: `${i} ${"a".repeat(1200)}`,
      crisis: false,
      cards: [],
      suggestions: [],
    }));
    const messages = chatMessages(long);
    assert.equal(messages.length, 20);
    assert.ok(messages[0].text.startsWith("5 "));
    assert.equal(messages[0].text.length, 1000);
  });
});
