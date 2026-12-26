import { describe, expect, it } from "vitest";

import { locations } from "@/data/locations";
import { locationsEn } from "@/data/locations-en";
import { toEnPath } from "@/lib/i18n";
import { SITE_ENTRIES } from "@/lib/site-urls";

describe("gebiedspagina's NL en EN zijn gelijk", () => {
  it("elke Nederlandse gebiedspagina heeft een Engelse met dezelfde opbouw", () => {
    expect(locationsEn.map((l) => l.path)).toHaveLength(locations.length);
    for (const nl of locations) {
      const en = locationsEn.find((l) => l.path === toEnPath(nl.path));
      expect(en, nl.path).toBeDefined();
      expect(en!.sections.map((s) => s.type), nl.path).toEqual(nl.sections.map((s) => s.type));
      expect(en!.postcodes, nl.path).toEqual(nl.postcodes);
      expect(en!.neighborhoods, nl.path).toEqual(nl.neighborhoods);
      expect(en!.guides, nl.path).toEqual(nl.guides);
      expect(en!.caseId, nl.path).toBe(nl.caseId);
      // Engels heeft één vraag extra: "Do you speak English?"
      expect(en!.faqs.length, nl.path).toBe(nl.faqs.length + 1);
    }
  });

  it("elke Nederlandse pagina in de sitemap heeft een Engelse versie", () => {
    const paths = SITE_ENTRIES.map((e) => e.path);
    const missing = paths.filter((p) => !p.startsWith("/en-gb") && !paths.includes(toEnPath(p)));
    expect(missing).toEqual([]);
  });
});
