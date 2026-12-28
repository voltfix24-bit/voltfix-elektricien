import { readdirSync, readFileSync } from "node:fs";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { BLOKKEN, BOVEN } from "@/components/sparky-site/teksten";
import { VOLTFIX } from "@/components/sparky/klant";
import { KENNISBANK } from "./kennisbank";

/** Zolang er geen AI achter zit, noemt Sparky zich ook niet zo. */
const AI = /\bA\.?I\b|\bKI\b|kunstmatige intelligentie|artificial intelligence/;
const MAPPEN = ["src/components/sparky", "src/components/sparky-site", "src/lib/sparky"];

/** Alle teksten in de code: gewone en samengestelde teksten en tekst in de opmaak, geen commentaar. */
function teksten(naam: string, code: string): string[] {
  const uit: string[] = [];
  const kijk = (n: ts.Node) => {
    if (
      ts.isStringLiteralLike(n) ||
      ts.isJsxText(n) ||
      n.kind === ts.SyntaxKind.TemplateHead ||
      n.kind === ts.SyntaxKind.TemplateMiddle ||
      n.kind === ts.SyntaxKind.TemplateTail
    )
      uit.push((n as ts.LiteralLikeNode).text);
    ts.forEachChild(n, kijk);
  };
  kijk(ts.createSourceFile(naam, code, ts.ScriptTarget.Latest, true));
  return uit;
}

describe("Sparky noemt zich geen AI", () => {
  it("herkent het woord in tekst, maar niet in commentaar of andere woorden", () => {
    const vind = (code: string) => teksten("x.tsx", code).filter((t) => AI.test(t));
    expect(vind('const a = "de AI-chatbot"')).toHaveLength(1);
    expect(vind("const a = `${x}, the AI chatbot`")).toHaveLength(1);
    expect(vind("const a = <p>Vraag AI</p>")).toHaveLength(1);
    expect(vind('// zonder AI\nconst a = "MAIL en Thai"')).toHaveLength(0);
  });
  it("in geen enkele tekst van de chat en de blokken", () => {
    const bestanden = MAPPEN.flatMap((map) =>
      readdirSync(map, { recursive: true, encoding: "utf8" })
        .filter((f) => /\.(tsx?|js)$/.test(f) && !/\.test\.|\.d\.ts$/.test(f))
        .map((f) => `${map}/${f}`),
    );
    expect(bestanden.length).toBeGreaterThan(30);
    const fout = bestanden.flatMap((f) =>
      teksten(f, readFileSync(f, "utf8"))
        .filter((t) => AI.test(t))
        .map((t) => `${f}: ${t.trim()}`),
    );
    expect(fout).toEqual([]);
  });
  it("in geen enkel antwoord uit de kennisbank", () => {
    expect(KENNISBANK.filter((k) => AI.test(`${k.nl} ${k.en}`)).map((k) => k.id)).toEqual([]);
  });
  it("blijft zeggen dat het een chatbot is", () => {
    const t = VOLTFIX.teksten;
    for (const x of [t.ingang, t.onder, t.start, t.label, BOVEN.knop, BOVEN.wie])
      for (const taal of ["nl", "en"] as const) expect(x[taal]).toMatch(/chatbot/i);
    for (const b of Object.values(BLOKKEN))
      for (const taal of ["nl", "en"] as const) expect(b.tekst[taal]).toContain("chatbot");
  });
});
