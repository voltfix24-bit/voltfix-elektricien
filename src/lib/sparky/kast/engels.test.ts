import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
// @ts-expect-error de kastmodule is gewoon JavaScript
import { vertaal, vertaalMee } from "./ontwerp/engels.js";
// @ts-expect-error de kastmodule is gewoon JavaScript
import { devices } from "./apparaten.js";
// @ts-expect-error de kastmodule is gewoon JavaScript
import { catalog, modeTitle } from "./indeling.js";
import { ontwerpZin } from "../kast-route";
import { start } from "./index.js";

const ZELFDE = new Set(["Oven", "Sauna", "Garage", "Boiler", "Later"]);
describe("het indeelscherm in het Engels", () => {
  it("kent elk onderdeel en elk apparaat", () => {
    const onderdelen = Object.values(catalog as Record<string, Record<string, unknown>>).flatMap(
      (c) => [c["label"], c["short"], c["purpose"], c["help"]],
    );
    const apparaten = Object.values(devices as Record<string, string[]>).flatMap((d) => [
      d[0],
      ...d.slice(2, 5),
      ...(d[5]?.split("|") ?? []),
    ]);
    for (const x of [...onderdelen, ...apparaten, ...Object.values(modeTitle)] as string[])
      if (x && !ZELFDE.has(x)) expect(vertaal(x), x).not.toBe(x);
  });
  it("kent de vaste zinnen uit de schermen", () => {
    const code =
      readFileSync("src/lib/sparky/kast/ontwerp/openKast.js", "utf8") +
      readFileSync("src/lib/sparky/kast/ontwerp/slepen.js", "utf8");
    const zinnen = [...code.matchAll(/'(?:<p[^>]*>)?([A-Z][^'<>]*(?: [^'<>]+)+)(?:<\/p>)?'/g)]
      .map((m) => m[1]!)
      .filter((x) => /[.?]$/.test(x) && !x.startsWith("Geef "));
    expect(zinnen.length).toBeGreaterThan(20);
    for (const x of zinnen) expect(vertaal(x), x).not.toBe(x);
  });
  it("vertaalt samengestelde tekst en laat eigen woorden staan", () => {
    expect(vertaal("3 fasen · vanaf € 845")).toBe("3 phases · from €845");
    expect(vertaal("Hoofdkast · onder · plekken 3–4")).toBe("Main box · bottom · slots 3–4");
    expect(vertaal("Aardlek\u00adschakelaar")).toBe("RCD");
    expect(vertaal("Mijn draaibank")).toBe("Mijn draaibank");
    expect(vertaal("Your fuse box")).toBe("Your fuse box");
  });
  it("laat een eigen naam staan, ook als het een bekend woord is", () => {
    vi.stubGlobal(
      "MutationObserver",
      class {
        observe() {}
        disconnect() {}
      },
    );
    const stop = vertaalMee({ nodeType: 9, childNodes: [] }, () => ["Wasdroger"]);
    expect(vertaal("Wasdroger")).toBe("Wasdroger");
    expect(vertaal("Wijzig Wasdroger")).toBe("Change Wasdroger");
    stop();
    vi.unstubAllGlobals();
    expect(vertaal("Wasdroger")).not.toBe("Wasdroger");
  });
  it("zegt de indeling ook in het Engels", () => {
    expect(ontwerpZin(start(), "en")).toMatch(/^3 phases · 9 standard circuits · 3 RCDs/);
    expect(ontwerpZin(start())).toContain("9 gewone groepen");
  });
});
