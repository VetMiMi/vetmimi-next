import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildKnowledge } from "./knowledge.ts";

describe("chat knowledge", () => {
  const text = buildKnowledge({
    services: {
      items: {
        individual: { name: "Individual Art Therapy", imageAlt: "A red field" },
      },
    },
    home: {
      faq: { q: "Do I need to know how to draw?", a: "No." },
      about: { link: "Get to know Daw Mi →" },
      stories: { readStoryLabel: "Read story: {title}" },
    },
    contact: {
      details: { email: "hello@example.com" },
      form: { name: { label: "Name" } },
    },
    book: {
      boundary: "<strong>This is not a crisis service.</strong> Call 000.",
      step3: { name: { label: "Full name" } },
    },
    legal: { privacy: { body: "We keep booking records." } },
    session: { title: "Your session" },
  });

  it("holds the values of the areas a visitor asks about, without tags", () => {
    assert.equal(
      text,
      [
        "Individual Art Therapy",
        "Do I need to know how to draw?",
        "No.",
        "hello@example.com",
        "This is not a crisis service. Call 000.",
      ].join("\n"),
    );
  });

  it("leaves out alt text, forms, links, templates and the other areas", () => {
    for (const absent of [
      "red field",
      "Name",
      "Get to know",
      "{title}",
      "records",
      "session",
    ]) {
      assert.ok(!text.includes(absent), absent);
    }
  });

  it("stays within the API's limit, ending on a whole line", () => {
    const long = buildKnowledge({
      about: Object.fromEntries(
        Array.from({ length: 900 }, (_, i) => [`p${i}`, "မ".repeat(49)]),
      ),
    });
    assert.ok(long.length <= 40_000);
    assert.ok(long.endsWith("မ".repeat(49)));
  });
});
