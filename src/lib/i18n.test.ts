import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { hasBookingFlow } from "./booking-paths";
import { counterpartPath, EN_SLUG_OVERRIDES, NL_PATHS, otherLangPath } from "./i18n";

/** Alle openbare adressen, afgeleid van de routebestanden zelf. */
const routes = new Set(
  readdirSync(fileURLToPath(new URL("../routes", import.meta.url)))
    .filter((file) => file.endsWith(".tsx") && !file.startsWith("__"))
    .map((file) => file.replace(/\.tsx$/, ""))
    .map((name) =>
      name === "index" ? "/" : name === "en-gb.index" ? "/en-gb" : `/${name.replaceAll(".", "/")}`,
    ),
);

describe("taalknop en onthouden taal", () => {
  it("stuurt vanaf geen enkele pagina naar een adres dat niet bestaat", () => {
    expect(routes.size).toBeGreaterThan(40);
    for (const path of routes) {
      expect(routes, `taalknop op ${path}`).toContain(otherLangPath(path));
      const pair = counterpartPath(path);
      if (pair) expect(routes, `onthouden taal op ${path}`).toContain(pair);
    }
  });

  it("wisselt bij elk paar heen en weer naar dezelfde pagina", () => {
    for (const nl of [...NL_PATHS, ...Object.keys(EN_SLUG_OVERRIDES)]) {
      const en = counterpartPath(nl);
      expect(en, nl).toMatch(/^\/en-gb/);
      expect(counterpartPath(en!)).toBe(nl);
    }
  });

  it("laat pagina's zonder Engelse versie staan, zoals een tekenlink", () => {
    for (const path of [
      "/ondertekenen",
      "/aanvullen",
      "/auth",
      "/admin/leads",
      "/bestaat-niet",
    ]) {
      expect(counterpartPath(path), path).toBeNull();
    }
    expect(otherLangPath("/elektricien-diemen")).toBe("/en-gb/electrician-diemen");
    expect(otherLangPath("/perilex-zelf-aansluiten")).toBe("/en-gb/perilex-amsterdam");
    expect(otherLangPath("/ondertekenen")).toBe("/en-gb");
    expect(otherLangPath("/en-gb/additional-information")).toBe("/");
  });
});

describe("tijdkiezer onderaan de pagina", () => {
  it("ontbreekt op pagina's waar niemand een tijd aanvraagt, ook met een schuine streep erachter", () => {
    for (const path of [
      "/aanmelden",
      "/onboarding",
      "/topup-klaar",
      "/ondertekenen",
      "/ondertekenen/",
      "/contact/",
    ]) {
      expect(hasBookingFlow(path), path).toBe(false);
    }
    for (const path of ["/", "/en-gb", "/over-ons", "/laadpaal-amsterdam"]) {
      expect(hasBookingFlow(path), path).toBe(true);
    }
  });
});
