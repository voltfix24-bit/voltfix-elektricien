import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { altijdLicht, themaScript } from "@/lib/thema";

/** De twee donkere blokken uit styles.css: de site en de groepenkastpagina. */
const css = readFileSync("src/styles.css", "utf8");
const blokken = [...css.matchAll(/@variant dark \{\s*(--background:[\s\S]*?)\n {2}\}/g)].map(
  ([, b]) =>
    Object.fromEntries(
      [...b!.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-f]{6});/g)].map(([, k, v]) => [k!, v!]),
    ),
);
const licht = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const contrast = (a: string, b: string) => {
  const [hoog, laag] = [licht(a), licht(b)].sort((x, y) => y - x);
  return (hoog! + 0.05) / (laag! + 0.05);
};

describe("donkere weergave", () => {
  const [site, kast] = blokken as [Record<string, string>, Record<string, string>];

  it("heeft beide blokken, en die vertellen hetzelfde", () => {
    expect(blokken).toHaveLength(2);
    for (const [naam, kleur] of Object.entries(kast)) expect(site[naam], naam).toBe(kleur);
  });

  it("knoppen om te bellen, te appen en aan te vragen halen 7:1", () => {
    for (const k of ["destructive", "whatsapp", "cta"])
      expect(contrast(site[k]!, site[`${k}-foreground`]!), k).toBeGreaterThanOrEqual(7);
  });

  it("die knoppen springen eruit op pagina, kaart en merkbaan", () => {
    for (const k of ["destructive", "whatsapp", "cta"])
      for (const vlak of ["background", "card", "brand-panel"])
        expect(contrast(site[k]!, site[vlak]!), `${k} op ${vlak}`).toBeGreaterThanOrEqual(4.5);
  });

  it("tekst haalt op elke laag minstens 4,5:1", () => {
    for (const tekst of ["foreground", "muted-foreground", "primary-ink", "destructive-ink"])
      for (const vlak of ["background", "surface", "card", "popover"])
        expect(contrast(site[tekst]!, site[vlak]!), `${tekst} op ${vlak}`).toBeGreaterThanOrEqual(
          4.5,
        );
  });

  it("lagen lopen op van donker naar licht, zonder zwart", () => {
    const l = ["background", "surface", "card", "popover"].map((k) => licht(site[k]!));
    expect(l[0]).toBeGreaterThan(0);
    expect([...l].sort((a, b) => a - b)).toEqual(l);
  });

  it("veldranden halen 3:1", () => {
    for (const vlak of ["background", "card"])
      expect(contrast(site.input!, site[vlak]!)).toBeGreaterThanOrEqual(3);
  });
});

describe("altijdLicht", () => {
  it("houdt interne pagina's licht en de website niet", () => {
    for (const p of [
      "/online-boeken",
      "/admin",
      "/admin/leads",
      "/auth",
      "/inloggen",
      "/aanvullen",
      "/en-gb/additional-information",
      "/ondertekenen",
    ])
      expect(altijdLicht(p), p).toBe(true);
    for (const p of ["/", "/contact", "/en-gb", "/groepenkast-amsterdam"])
      expect(altijdLicht(p), p).toBe(false);
  });
});

it("laat een gedwongen licht thema staan bij opgeslagen donker en testmodus", () => {
  const attrs = new Map([["data-theme", "light"]]);
  const html = { hasAttribute: attrs.has.bind(attrs), setAttribute: attrs.set.bind(attrs) };
  const storage = new Map([["vf-thema", "dark"]]);
  const run = new Function("document", "localStorage", "location", themaScript);
  run(
    { documentElement: html },
    { getItem: storage.get.bind(storage), setItem: storage.set.bind(storage) },
    { search: "?thema=test" },
  );
  expect(storage.get("vf-thema-test")).toBe("1");
  expect(attrs.get("data-theme")).toBe("light");
});
