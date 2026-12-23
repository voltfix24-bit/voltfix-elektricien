import { useEffect, useState, type CSSProperties } from "react";
import { T, type Blok, type Dienst, type Taal, type Tekst } from "@/lib/sparky/contract";
import { DIENSTEN } from "@/lib/sparky/diensten";
import { huisVan, type Actie, type Gesprek } from "@/lib/sparky/gesprek";
import { begrepen } from "@/lib/sparky/herken";
import { bedrag, isKantoortijd } from "@/lib/sparky/tarief";
import { leesAntwoord, leesVoorkeur } from "@/lib/sparky/werkbon";
import { Lamp } from "./lamp";
import { Fasen } from "./voorbeeld";

/** De onderdelen waarmee het scherm zichzelf opbouwt. */
const rustig = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export const DENKTIJD = () => (rustig() ? 0 : 1100);
const n = (i: number) => ({ "--n": i }) as CSSProperties;

/* ---------- Je eigen zin, met wat Sparky eruit haalt ---------- */
export function Zin({ tekst, leest = false }: { tekst: string; leest?: boolean }) {
  const delen = begrepen(tekst);
  let vanaf = 0;
  return (
    <p className={`zin${leest ? " leest" : ""}`}>
      {delen.map(([a, b], i) => {
        const voor = tekst.slice(vanaf, a);
        vanaf = b;
        return (
          <span key={a}>
            {voor}
            <mark style={n(i)}>{tekst.slice(a, b)}</mark>
          </span>
        );
      })}
      {tekst.slice(vanaf)}
    </p>
  );
}

export function Denkt({ tekst, taal }: { tekst: string; taal: Taal }) {
  return (
    <>
      <Zin tekst={tekst} leest />
      <Lijn tekst={taal === "nl" ? "Even kijken…" : "Let me see…"} sterkte={0.25} />
      <div className="schets" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </div>
    </>
  );
}

/* ---------- Wat Sparky zegt, woord voor woord ---------- */
export function Lijn({ tekst, sterkte }: { tekst: string; sterkte: number }) {
  return (
    <div className="lijn">
      <Lamp sterkte={sterkte} />
      <p role="status" key={tekst}>
        {tekst.split(" ").map((w, i) => (
          <span key={i} style={n(i)}>
            {w}{" "}
          </span>
        ))}
      </p>
    </div>
  );
}
export function lijnTekst(g: Gesprek, aangepast: boolean): Tekst | null {
  const eerste = !g.klaar.length;
  const over = {
    diensten: T(
      "Kies er een, of zeg het in je eigen woorden.",
      "Pick one, or say it in your own words.",
    ),
    vraag: eerste
      ? T("Ik help je. Laat het me zien.", "I'm on it. Show me.")
      : T("Duidelijk. Dit wil ik nog weten.", "Got it. I need to know this too."),
    check: T("Ik heb een vermoeden. Probeer dit eerst.", "I have a hunch. Try this first."),
    uitkomst: T(
      "Dit heb ik voor je klaargezet. Jij beslist.",
      "Here's what I put together. You decide.",
    ),
    wanneer: T("Kies een moment, of typ het.", "Pick a moment, or type it."),
    adres: T("Laatste stap.", "Last step."),
    antwoord: T("Dit weet ik erover.", "Here's what I know."),
  } as Partial<Record<Gesprek["stap"], Tekst>>;
  const t = over[g.stap];
  if (!t) return null;
  if (!aangepast) return t;
  // Na een aanpassing alleen de laatste zin, zodat het kort blijft.
  const kort = (x: string) => x.split(". ").at(-1);
  return T(`Aangepast. ${kort(t.nl)}`, `Updated. ${kort(t.en)}`);
}

/** Midden in de zin geen hoofdletter, behalve bij namen als VvE of Perilex. */
const klein = (x: string) =>
  /^\p{Lu}\p{Ll}/u.test(x) && !/^(Perilex|VvE|Quooker)/.test(x)
    ? x[0].toLowerCase() + x.slice(1)
    : x;

/* ---------- Je klus als één zin die meegroeit ---------- */
export function Verhaal({ g, taal, doe }: { g: Gesprek; taal: Taal; doe: (a: Actie) => void }) {
  if (!g.dienst || g.kamer || !["vraag", "check", "uitkomst", "wanneer", "adres"].includes(g.stap))
    return null;
  const def = DIENSTEN[g.dienst];
  const nl = taal === "nl";
  const stukken: { code: string; tekst: string; tik: () => void; open?: boolean }[] = [
    {
      code: "dienst",
      tekst: g.dienst === "storing" ? (nl ? "Storing" : "Power problem") : def.naam[taal],
      tik: () => doe({ type: "naar", stap: "diensten" }),
    },
  ];
  for (const v of def.vragen) {
    const a = g.antwoorden[v.code];
    if (!a || !g.klaar.includes(v.code) || v.code === g.vraag) continue;
    if (!(v.tonenAls?.(g.antwoorden) ?? true)) continue;
    const kort = v.kort?.[taal] ?? "Foto";
    const tekst =
      a.soort === "foto"
        ? a.overgeslagen
          ? `${klein(kort)}: ${nl ? "geen" : "none"}`
          : `${klein(kort)} ✓`
        : a.soort === "tekst" && a.tekst
          ? a.tekst
          : klein(leesAntwoord(v, a, taal));
    stukken.push({
      code: v.code,
      tekst,
      tik: () => doe({ type: "wijzig", code: v.code }),
    });
  }
  if (g.voorkeur && g.stap === "adres")
    stukken.push({
      code: "voorkeur",
      tekst:
        g.voorkeur.soort === "datum"
          ? leesVoorkeur(g.voorkeur, taal)
          : klein(leesVoorkeur(g.voorkeur, taal)),
      tik: () => doe({ type: "naar", stap: "wanneer" }),
    });
  return (
    <div
      className="verhaal"
      role="group"
      aria-label={nl ? "Je klus, tik op een woord om het te wijzigen" : "Your job, tap to edit"}
    >
      {stukken.map((s, i) => (
        <button
          key={`${s.code}:${s.tekst}`}
          style={n(i)}
          onClick={s.tik}
          aria-label={`${nl ? "Wijzig" : "Edit"}: ${s.tekst}`}
        >
          {s.tekst}
        </button>
      ))}
      {g.stap === "adres" ? null : <i aria-hidden="true" />}
    </div>
  );
}

/* ---------- Onderdelen bij een antwoord ---------- */
export function BlokView({ blok, taal }: { blok: Blok; taal: Taal }) {
  const nl = taal === "nl";
  if (blok.soort === "gebied")
    return (
      <ul className="gebied">
        {blok.plaatsen.map((p, i) => (
          <li key={p} style={n(i)}>
            {p}
          </li>
        ))}
      </ul>
    );
  if (blok.soort === "prijzen") {
    const top = Math.max(...blok.regels.map((r) => r.euro));
    return (
      <ul className="prijzen">
        {blok.regels.map((r) => (
          <li key={r.naam.nl}>
            {r.tekening ? <Fasen drie={r.tekening === "drie_fasen"} /> : null}
            <span>
              {r.naam[taal]}
              <i style={{ "--deel": r.euro / top } as CSSProperties} />
            </span>
            <b>
              {r.vanaf ? <small>{nl ? "vanaf" : "from"}</small> : null}
              {bedrag(r.euro * 100, taal)}
            </b>
          </li>
        ))}
      </ul>
    );
  }
  const overdag = isKantoortijd(new Date());
  return (
    <div className="tijden">
      <div className={overdag ? "nu" : ""}>
        <small>{nl ? "Werkdag, 8 tot 18 uur" : "Weekdays, 8 am to 6 pm"}</small>
        <b>{bedrag(blok.overdag * 100, taal)}</b>
        {overdag ? <em>{nl ? "Nu" : "Now"}</em> : null}
      </div>
      <div className={overdag ? "" : "nu"}>
        <small>{nl ? "Avond, nacht, weekend" : "Evenings, nights, weekends"}</small>
        <b>{bedrag(blok.daarbuiten * 100, taal)}</b>
        {overdag ? null : <em>{nl ? "Nu" : "Now"}</em>}
      </div>
    </div>
  );
}

/* ---------- Wat je nu kunt zeggen ---------- */
export const tips = (g: Gesprek, voorstel: Dienst | null, zin: string): Tekst[] =>
  alleTips(g, voorstel).filter((x) => x.nl !== zin && x.en !== zin);
function alleTips(g: Gesprek, voorstel: Dienst | null): Tekst[] {
  const huis = huisVan(g, "waar");
  const anders = huis.alles
    ? T("Alleen de keuken", "Only the kitchen")
    : huis.plekken.some((p) => p.kamer === "slaapkamer")
      ? T("Nee, de keuken", "No, the kitchen")
      : T("Nee, de slaapkamer", "No, the bedroom");
  const kost = T("Wat kost dit?", "What does this cost?");
  const metPrijs = g.dienst && ["storing", "groepenkast", "laadpaal"].includes(g.dienst);
  switch (g.stap) {
    case "vraag":
      if (g.dienst === "storing" && g.klaar.includes("waar"))
        return [anders, T("Alles is uit", "Everything is out"), kost];
      return metPrijs && !g.kamer ? [kost] : [];
    case "check":
      return [anders, kost];
    case "uitkomst":
      return [
        ...(g.dienst === "storing"
          ? [T("Liever morgen", "Tomorrow suits me")]
          : [T("Later, geen haast", "Later, no rush")]),
        T("Kan ik pinnen?", "Can I pay by card?"),
        T("Hoe zit het met garantie?", "What about warranty?"),
      ];
    case "antwoord":
      return g.dienst || voorstel
        ? [T("Hoe zit het met garantie?", "What about warranty?")]
        : [
            T("Wat kost een groepenkast?", "What does a fuse box cost?"),
            T("Waar werken jullie?", "Which area do you cover?"),
          ];
    default:
      return [];
  }
}

/* ---------- De balk op de homepage schrijft voorbeelden ---------- */
export const VOORBEELDEN: Tekst[] = [
  T("De vaatwasser doet niks", "The dishwasher is dead"),
  T("Het licht in de badkamer knippert", "The bathroom light flickers"),
  T("Wat kost een groepenkast?", "What does a fuse box cost?"),
  T("Ik wil een laadpaal laten plaatsen", "I want to install an EV charger"),
];
export function useVoorbeeldzin(taal: Taal, aan: boolean): string {
  const [i, zetI] = useState(0);
  const [lang, zetLang] = useState(99);
  const zin = VOORBEELDEN[i][taal];
  useEffect(() => {
    if (!aan || rustig()) return;
    const id =
      lang < zin.length
        ? setTimeout(() => zetLang(lang + 1), 42)
        : setTimeout(() => {
            zetI((i + 1) % VOORBEELDEN.length);
            zetLang(0);
          }, 2600);
    return () => clearTimeout(id);
  }, [aan, i, lang, zin]);
  return zin.slice(0, lang);
}
