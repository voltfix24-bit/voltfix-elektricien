import { readdirSync, readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SparkyBalkKnop } from "@/components/sparky-site/blok";
import { zetSparky } from "@/components/sparky-site/oproep";
import { knopOpPad, PLEK_PADEN, plekVanPad } from "./plek";
import { sparkyPlekken, type SparkyPlek } from "./schakelaar";

const nu = vi.hoisted(() => ({ pad: "/", sparky: [] as string[] }));
vi.mock("@tanstack/react-router", async (echt) => ({
  ...(await echt<typeof import("@tanstack/react-router")>()),
  getRouteApi: () => ({ useLoaderData: () => ({ sparky: nu.sparky }) }),
  useRouterState: ({ select }: { select: (s: unknown) => unknown }) =>
    select({ location: { pathname: nu.pad } }),
}));

const NERGENS = [
  "/contact",
  "/en-gb/contact",
  "/spoed-elektricien-amsterdam",
  "/en-gb/groepenkast-samenstellen",
  "/perilex-stekker",
  "/groepenkast-amsterdam/iets",
  "/en-gbx",
];

describe("van route naar plek", () => {
  it.each(sparkyPlekken.flatMap((p) => PLEK_PADEN[p].map((pad) => [pad, p] as const)))(
    "%s hoort bij %s, ook met een slash aan het eind",
    (pad, plek) => {
      expect(plekVanPad(pad)).toBe(plek);
      expect(plekVanPad(`${pad}/`)).toBe(plek);
      expect(knopOpPad(pad, [plek])).toBe(true);
      expect(
        knopOpPad(
          pad,
          sparkyPlekken.filter((p) => p !== plek),
        ),
      ).toBe(false);
      expect(knopOpPad(pad, [])).toBe(false);
    },
  );
  it.each(NERGENS)("%s heeft geen plek, ook niet als alles aanstaat", (pad) => {
    expect(plekVanPad(pad)).toBeNull();
    expect(knopOpPad(pad, sparkyPlekken)).toBe(false);
  });
  it("noemt precies de routes waar SparkyBlok of SparkyBoven echt staat", () => {
    const lees = (pad: string) => readFileSync(`src/${pad}`, "utf8");
    const plekIn = (code: string): SparkyPlek | undefined =>
      /<SparkyBoven\b/.test(code)
        ? "home"
        : (/<SparkyBlok\s[^>]*plek="(\w+)"/.exec(code)?.[1] as SparkyPlek | undefined);
    // Een route zet het blok zelf neer, of gebruikt een onderdeel uit src/components dat dat doet.
    const onderdelen = readdirSync("src/components", { recursive: true, encoding: "utf8" })
      .filter((f) => f.endsWith(".tsx") && !f.startsWith("sparky"))
      .flatMap((f) => {
        const plek = plekIn(lees(`components/${f}`));
        return plek ? [[`@/components/${f.slice(0, -4)}`, plek] as const] : [];
      });
    const echt = readdirSync("src/routes", { recursive: true, encoding: "utf8" })
      .filter((f) => f.endsWith(".tsx"))
      .flatMap((f) => {
        const code = lees(`routes/${f}`);
        const plek =
          plekIn(code) ??
          onderdelen.find(([van]) => new RegExp(`from ["']${van}["']`).test(code))?.[1];
        const route = /createFileRoute\(\s*["']([^"']+)["']/.exec(code)?.[1];
        return plek && route ? [`${plek} ${route.replace(/\/+$/, "") || "/"}`] : [];
      });
    const lijst = sparkyPlekken.flatMap((p) => PLEK_PADEN[p].map((pad) => `${p} ${pad}`));
    expect(echt.sort()).toEqual(lijst.sort());
  });
});

describe("de knop onderaan een telefoon", () => {
  const toon = (pad: string, sparky: SparkyPlek[], taal: "nl" | "en" = "nl") => {
    Object.assign(nu, { pad, sparky });
    return renderToStaticMarkup(createElement(SparkyBalkKnop, { taal }));
  };
  beforeEach(() => zetSparky({ loopt: false }));
  it("staat alleen op een gekozen pagina en volgt de route", () => {
    expect(toon("/stroomstoring-amsterdam", ["storing"])).toContain("Vraag Sparky");
    expect(toon("/en-gb/stroomstoring-amsterdam/", ["storing"], "en")).toContain("Ask Sparky");
    expect(toon("/contact", ["storing"])).toBe("");
    expect(toon("/", ["storing"])).toBe("");
    expect(toon("/stroomstoring-amsterdam", [])).toBe("");
  });
  it("komt ook met een lopend gesprek niet op een andere pagina", () => {
    zetSparky({ loopt: true });
    expect(toon("/contact", ["storing"])).toBe("");
  });
});
