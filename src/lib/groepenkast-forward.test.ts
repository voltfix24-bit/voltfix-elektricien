import { it, expect } from "vitest";
import fixture from "./groepenkast-v1.fixture.json";
import {
  bookingForwardConfig,
  buildGroupFields,
  runBookingForward,
} from "./booking-forward.server";

const input: Parameters<typeof buildGroupFields>[0] = {
  hostname: "voltfix.nl",
  isTest: false,
  quoteRequestId: fixture.quoteRequestId,
  idempotencyKey: fixture.idempotencyKey,
  locale: "nl",
  name: fixture.name,
  email: null,
  phone: fixture.phone,
  photoCount: 2,
  group: {
    photoReview: "photo",
    planning: {
      schemaVersion: 1,
      mode: "preference",
      kind: "specific_date",
      date: "2028-04-04",
      daypart: "morning",
    },
    street: "Teststraat",
    houseNumber: "1",
    city: "Teststad",
    postalCode: "1010AA",
    extraGroups: 1,
    customerNote: "Graag bellen",
  },
  choices: {
    packageName: "Basis",
    options: [{ label: "Bel", priceCents: 1000 }],
    totalPriceCents: 95000,
  },
};
it("gebruikt de eigen schakelaar en het vaste sparky-v1 voorbeeld", () => {
  const env = {
    BOOKING_SPARKY_FORWARD_ENABLED: "true",
    BOOKING_SPARKY_FORWARD_URL: "https://example.test/api/public/web-intake/sparky",
    WEB_INTAKE_SECRET: "x".repeat(32),
  };
  expect(bookingForwardConfig(env, "groepenkast").enabled).toBe(false);
  expect(
    bookingForwardConfig({ ...env, BOOKING_GROEPENKAST_FORWARD_ENABLED: "true" }, "groepenkast")
      .enabled,
  ).toBe(true);
  expect(buildGroupFields(input)).toEqual({ ok: true, fields: fixture });
  expect(buildGroupFields({ ...input, isTest: true }).ok).toBe(false);
  expect(
    buildGroupFields({
      ...input,
      group: { ...input.group, photoReview: "survey" },
      choices: { ...input.choices, totalPriceCents: null },
    }),
  ).toMatchObject({
    fields: { shownRoute: "schouw", shownPriceKind: "", shownPriceInclVatCents: "" },
  });
});
it("weigert een andere route of dienst bij het ophalen uit de wachtrij", async () => {
  const quote = {
    id: fixture.quoteRequestId,
    booking_service: "groepenkast",
    booking_route: "survey",
    service_answers: { groepenkast: input.choices },
  };
  for (const q of [quote, { ...quote, booking_route: "photo", booking_service: "perilex" }])
    await expect(runBookingForward({} as never, q, { fields: fixture }, "token")).rejects.toThrow(
      "not eligible",
    );
});
