import { afterEach, expect, it, vi } from "vitest";
import fixtures from "./formulieren-v1.fixture.json";
import { bookingForwardConfig, buildFormFields, runBookingForward } from "./booking-forward.server";
import { prepareForm, resolveAddress, scheduleNumber } from "./forms-forward.server";
import { emptyPerilexAnswers, recalculatePerilexPrice } from "./booking/perilex-routing";
import { formDict } from "./i18n";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
const form = new FormData();
form.set("houseNumber", "12B");
form.set("addressLine", "Teststraat 12B");
const data = { postalCode: "1010 AA", message: "Graag bellen", jobType: "Anders" };
const snapshot = recalculatePerilexPrice({
  ...emptyPerilexAnswers,
  intent: "new_installation",
  reviewChoice: "site_survey",
});
const raw = {
  ...fixtures[2],
  planning: { kind: "specific_date", date: "2028-04-04", daypart: "morning" },
};
const pdok = () =>
  Response.json({
    response: {
      docs: [
        {
          postcode: "1010AA",
          huisnummer: 12,
          straatnaam: "Teststraat",
          woonplaatsnaam: "Teststad",
        },
      ],
    },
  });

it.each(["nl", "en"] as const)("bouwt de drie contracten in %s", async (locale) => {
  const fetch = vi.fn(pdok);
  vi.stubGlobal("fetch", fetch);
  const forms = [
    prepareForm(
      { ...data, jobType: locale === "nl" ? "Anders" : "Other" },
      form,
      null,
      null,
      false,
    ),
    prepareForm(
      {
        ...data,
        jobType: "Afspraak · Teststad",
        appointmentDate: "Test (2028-04-04)",
        appointmentSlot: "09:00 – 10:00",
      },
      form,
      null,
      null,
      false,
    ),
    prepareForm(data, form, snapshot, raw, false),
  ];
  for (const [i, prepared] of forms.entries()) {
    if (!prepared) throw Error("ontbrekend formulier");
    const fixture = fixtures[i];
    const input = {
      ...fixture,
      locale,
      hostname: "voltfix.nl",
      isTest: false,
      photoCount: 2,
      form: prepared,
    };
    const expected = { ...fixture, locale };
    if (locale === "en" && !i) expected.summary = expected.summary.replace("Anders", "Other");
    expect(await buildFormFields(input)).toEqual({ ok: true, fields: expected });
    expect(await buildFormFields({ ...input, isTest: true })).toMatchObject({ ok: false });
  }
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(fetch).toHaveBeenCalledWith(
    expect.stringMatching(/q=postcode%3A1010AA%20and%20huisnummer%3A12$/),
    expect.anything(),
  );
  expect(
    formDict[locale].jobTypes.map(
      (jobType) => prepareForm({ ...data, jobType }, form, null, null, true)?.fields.sparkyService,
    ),
  ).toEqual([
    "storing",
    "groepenkast",
    "perilex",
    "storing",
    "stopcontact_verlichting",
    "laadpaal",
    "overig",
  ]);
});
it("houdt klanttekst apart en kapt af", async () => {
  const message = "Aanvraag via het groepenkastformulier\n" + "x".repeat(2020);
  const prepared = prepareForm(data, form, snapshot, { ...raw, customerNote: message }, false)!;
  const result = await buildFormFields({
    ...fixtures[2],
    locale: "nl",
    hostname: "voltfix.nl",
    isTest: false,
    photoCount: 2,
    form: prepared,
  });
  expect(result).toMatchObject({
    fields: { summary: fixtures[2].summary, customerNote: expect.stringContaining("Ingekort") },
  });
});
it("weigert onvolledige of dubbelzinnige adressen en een ontbrekend PDOK-resultaat", async () => {
  for (const line of [
    "Teststraat",
    "1e Teststraat",
    "Teststraat 1, 2",
    "Teststraat 1 en 2",
    "Teststraat 0",
    "12B",
  ])
    expect(scheduleNumber(line)).toBeNull();
  expect(scheduleNumber("1e Teststraat 12")).toBe("12");
  expect(scheduleNumber("2de Teststraat 12 hs")).toBe("12 hs");
  expect(scheduleNumber("Teststraat12")).toBe("12");
  expect(scheduleNumber("Teststraat 12-14")).toBe("12-14");
  expect(scheduleNumber("Teststraat 12-A")).toBe("12-A");
  for (const number of ["12 hs", "12 II", "12-3", "12 2", "12A-2", "12b"])
    expect(scheduleNumber("Teststraat " + number)).toBe(number);
  expect(prepareForm({ ...data, postalCode: "1010" }, form, null, null, true)).toBeNull();
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(Response.json({ response: { docs: [] } }))
      .mockRejectedValueOnce(new DOMException("timeout", "TimeoutError")),
  );
  const timeout = vi.spyOn(AbortSignal, "timeout");
  expect(await resolveAddress("1010AA", "12")).toBeNull();
  expect(await resolveAddress("1010AA", "12")).toBeNull();
  expect(timeout).toHaveBeenCalledWith(2500);
});
it("blokkeert spam, test en namaak bij aflevering", async () => {
  for (const extra of [
    { is_test: true },
    { notification_status: "spam_review" },
    { service_answers: {} },
    { service_answers: { website_form: "schedule" } },
  ])
    await expect(
      runBookingForward(
        {} as never,
        { id: fixtures[0].quoteRequestId, service_answers: { website_form: "contact" }, ...extra },
        { fields: fixtures[0] },
        "token",
      ),
    ).rejects.toThrow(/not eligible|test request/);
  expect(bookingForwardConfig({ BOOKING_FORMS_FORWARD_ENABLED: "TRUE" }, "forms")).toMatchObject({
    reason: "switch_off",
  });
});

it("houdt standaard Perilex apart en geeft alleen vaste consumentenprijzen mee", () => {
  for (const [answers, route, price] of [
    [
      { intent: "connect_existing", preparation: "yes", urgency: "priority_24h" },
      "vaste_prijs",
      "12500",
    ],
    [{ intent: "new_installation", reviewChoice: "photo_review" }, "fotobeoordeling", ""],
    [{ intent: "fault_or_issue", issueType: "other" }, "offerte_op_afstand", ""],
    [{ intent: "fault_or_issue", issueType: "connection_hot" }, "monteur", ""],
  ] as const) {
    const priceSnapshot = recalculatePerilexPrice({ ...emptyPerilexAnswers, ...answers });
    const urgent = route !== "fotobeoordeling";
    expect(!prepareForm(data, form, priceSnapshot, raw, false)).toBe(urgent);
    expect(prepareForm(data, form, priceSnapshot, raw, true)?.fields).toMatchObject({
      urgent: String(urgent),
      shownRoute: route,
      shownPriceInclVatCents: price,
      sparkyService: "perilex",
    });
  }
  expect(
    prepareForm(
      data,
      form,
      recalculatePerilexPrice({
        ...emptyPerilexAnswers,
        intent: "connect_existing",
        preparation: "yes",
        urgency: "standard",
      }),
      raw,
      true,
    ),
  ).toBeNull();
});

it("houdt alles wat dringend kan zijn bij de spoedschakelaar", () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2028-04-03T22:30:00Z") });
  try {
    const slot = { jobType: "Afspraak · Teststad", appointmentSlot: "09:00 – 10:00" };
    for (const urgent of [
      { jobType: "Power outage or short circuit" },
      { jobType: "Stroomstoring of kortsluiting" },
      { jobType: "Emergency / fault" },
      { message: "We have no power" },
      { message: "Wij hebben stroomuitval" },
      { message: "De stroom is uitgevallen" },
      { message: "I smell burning" },
      { message: "De stroom is uit" },
      { message: "De stroom is weg" },
      { message: "De stroom is weggevallen" },
      { message: "De stroom viel ineens uit" },
      { message: "De stroom is ineens uit" },
      { message: "The power is out" },
      { message: "The power went off" },
      { message: "There is smoke" },
      { message: "Er komt een brandlucht uit de meterkast" },
      { ...slot, appointmentDate: "Vandaag (2028-04-04)" },
    ]) {
      expect(prepareForm({ ...data, ...urgent }, form, null, null, false)).toBeNull();
      expect(prepareForm({ ...data, ...urgent }, form, null, null, true)?.fields.urgent).toBe(
        "true",
      );
    }
    expect(
      prepareForm(
        { ...data, ...slot, appointmentDate: "Morgen (2028-04-05)" },
        form,
        null,
        null,
        false,
      )?.fields.urgent,
    ).toBe("false");
  } finally {
    vi.useRealTimers();
  }
});

it("laat gewone klussen met rookmelders of stroomkabels geen spoed worden", () => {
  for (const message of [
    "Please install a smoke detector",
    "Rookmelder ophangen",
    "Een stroomkabel wegwerken",
    "Stroom uit de meterkast naar de schuur",
  ])
    expect(prepareForm({ ...data, message }, form, null, null, false)).not.toBeNull();
});
