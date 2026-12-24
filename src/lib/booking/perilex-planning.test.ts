import { Route } from "@/routes/api/public/quote-request";
import { afterEach, describe, expect, it, vi } from "vitest";
import { conflictsWithRate, perilexRate, perilexWindow } from "./perilex-planning";
import { emptyPlanning, type PlanningPreference } from "./planning";
import { recalculatePerilexPrice } from "./perilex-routing";

const now = new Date("2026-12-24T09:30:00Z");
const day = (date: string): PlanningPreference => ({
  ...emptyPlanning,
  kind: "specific_date",
  date,
  daypart: "any",
});

describe("Perilex – tijdvak bij het door de server berekende tarief", () => {
  const rateFor = (urgency: "standard" | "priority_24h") =>
    perilexRate(
      recalculatePerilexPrice({ intent: "connect_existing", preparation: "yes", urgency }).route,
    );

  it("blokkeert vandaag en de gedeeltelijke dag bij normale planning", () => {
    const normal = rateFor("standard");
    expect(conflictsWithRate(normal, day("2026-12-24"), now)).toBe(true);
    expect(conflictsWithRate(normal, day("2026-12-25"), now)).toBe(true);
    expect(conflictsWithRate(normal, day("2026-12-29"), now)).toBe(false);
  });

  it("weigert een late datum en een te late middag bij voorrang", () => {
    const priority = rateFor("priority_24h");
    expect(conflictsWithRate(priority, day("2026-12-29"), now)).toBe(true);
    expect(conflictsWithRate(priority, day("2026-12-24"), now)).toBe(false);
    expect(conflictsWithRate(priority, { ...day("2026-12-25"), daypart: "morning" }, now)).toBe(
      false,
    );
    expect(conflictsWithRate(priority, { ...day("2026-12-25"), daypart: "afternoon" }, now)).toBe(
      true,
    );
  });

  it("laat zo snel mogelijk en in overleg zonder tariefwijziging toe", () => {
    for (const rate of ["standard", "priority_24h"] as const) {
      expect(conflictsWithRate(rate, emptyPlanning, now)).toBe(false);
      expect(conflictsWithRate(rate, { ...emptyPlanning, kind: "asap" }, now)).toBe(false);
    }
  });

  it("past de beperking niet toe op een beoordeling of schouw", () => {
    for (const reviewChoice of ["photo_review", "site_survey"] as const) {
      const rate = perilexRate(recalculatePerilexPrice({ intent: "unsure", reviewChoice }).route);
      expect(rate).toBeNull();
      expect(conflictsWithRate(rate, day("2026-12-24"), now)).toBe(false);
    }
  });

  it("gebruikt 24 verstreken uren in Amsterdam, ook bij zomer- en wintertijd", () => {
    expect(perilexWindow("priority_24h", new Date("2026-03-28T22:30:00Z")).max).toBe("2026-03-30");
    expect(perilexWindow("priority_24h", new Date("2026-10-24T22:30:00Z")).max).toBe("2026-10-25");
    expect(perilexWindow("standard", new Date("2026-12-23T23:00:00Z")).min).toBe("2026-12-25");
  });
});

describe("Perilex – servercontrole vóór verwerking", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it.each([
    ["standard", "2026-12-24"],
    ["priority_24h", "2026-12-29"],
  ])("weigert %s voor %s zonder netwerkverkeer", async (urgency, date) => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(now);
    vi.stubEnv("VITE_SUPABASE_URL", "http://localhost:54321");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test");
    const network = vi.fn(() => {
      throw new Error("Onverwachte netwerkaanroep");
    });
    vi.stubGlobal("fetch", network);
    const post = (
      Route.options as unknown as {
        server: { handlers: { POST: (ctx: { request: Request }) => Promise<Response> } };
      }
    ).server.handlers.POST;
    const body = new FormData();
    for (const [key, value] of Object.entries({
      name: "Test Klant",
      phone: "0612345678",
      postalCode: "1234AB",
      locale: "nl",
      jobType: "Perilex",
      bookingService: "perilex",
      perilexBooking: JSON.stringify({
        answers: { intent: "connect_existing", preparation: "yes", urgency },
        planning: day(date),
      }),
    }))
      body.set(key, value);
    const response = await post({
      request: new Request("http://localhost/api/public/quote-request", { method: "POST", body }),
    });
    expect(response.status).toBe(400);
    expect(await response.text()).toContain("Controleer de datum en het gekozen tarief.");
    expect(network).not.toHaveBeenCalled();
  });
});
