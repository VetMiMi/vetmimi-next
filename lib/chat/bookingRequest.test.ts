import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { EMPTY_DRAFT } from "../../app/[locale]/book/_components/bookingDraft.ts";
import { appointmentRequest, refusedFields } from "./bookingRequest.ts";

const slot = {
  startsAt: "2026-10-12T23:00:00Z",
  endsAt: "2026-10-13T00:00:00Z",
};
const service = {
  slug: "individual-art-therapy",
  name: "Individual Art Therapy",
  bookingAction: "request" as const,
  durationMinutes: 60,
  formats: ["online" as const, "in_person" as const],
};

describe("appointment request from the chat's booking form", () => {
  it("sends the chosen time and the details, trimmed", () => {
    const details = {
      ...EMPTY_DRAFT,
      name: " Thandar Visitor ",
      email: " thandar@example.com ",
      phone: " +61 400 000 000 ",
      format: "in_person" as const,
      note: " Quiet room please ",
    };
    assert.deepEqual(appointmentRequest(details, slot, service, "my"), {
      service: "individual-art-therapy",
      startsAt: "2026-10-12T23:00:00Z",
      format: "in_person",
      locale: "my",
      visitor: {
        name: "Thandar Visitor",
        email: "thandar@example.com",
        phone: "+61 400 000 000",
        note: "Quiet room please",
      },
      privacyAcknowledged: true,
      policyAcknowledged: true,
    });
  });

  it("leaves out an empty phone and note, and takes the service's first format", () => {
    const details = {
      ...EMPTY_DRAFT,
      name: "Thandar Visitor",
      email: "thandar@example.com",
    };
    const request = appointmentRequest(details, slot, service, "en");
    assert.equal(request.format, "online");
    assert.equal(request.visitor.phone, undefined);
    assert.equal(request.visitor.note, undefined);
  });

  it("names the fields the API refused, and no others", () => {
    assert.deepEqual(
      refusedFields({
        "/visitor/email": "must be a valid email",
        "/startsAt": "must be a valid date-time",
      }),
      { email: "email" },
    );
  });
});
