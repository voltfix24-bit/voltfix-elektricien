import { useState, useRef, useEffect } from "react";
import { snelleNotitie, start, vraag, type Concept, type Plan, type Type } from "@/lib/sparky/kast";
import { ontwerpZin } from "@/lib/sparky/kast-route";
import { kastTekst } from "@/lib/sparky/kast-taal";
import { prices } from "@/lib/pricing";
import { Kaart, veilig, Vink, type Omgeving } from "./schermen";

const GENOEMD: [Type, RegExp][] = [
  ["hob", /inductie|elektrisch koken|induction/i],
  ["ev", /laadpaal|laadpunt|charger/i],
  ["pump", /warmtepomp|heat pump/i],
  ["sun", /zonnepan|solar/i],
];

/** Koos de klant op de prijskaart al een kast, dan begint het ontwerp daar. */
const beginPlan = (o: Omgeving): Plan => {
  const f = o.g.antwoorden["fasen"];
  const s = start();
  return f?.soort === "keuze" && f.code === "een"
    ? { ...s, phase: 1, counts: { ...s.counts, group: 6 } }
    : s;
};

export function KastStap({ o, oud }: { o: Omgeving; oud?: Concept }) {
  const { plan } = o;
  const x = o.g.kast!,
    q = vraag(x),
    woorden = o.g.eigenWoorden ?? "",
    nl = o.taal === "nl",
    t = (x: string) => kastTekst(x, o.taal);
  const [tekst, set] = useState(
    q.key === "opmerking"
      ? (oud?.opmerking ?? "")
      : q.key === "groepen"
        ? String(oud?.groepen ?? "")
        : "",
  );
  const [lijst, kies] = useState<Type[]>(() => {
    if (q.soort !== "meerdere") return [];
    if (oud?.[q.key] !== undefined) return oud[q.key]?.map((d) => d.type) ?? [];
    if (q.key === "now" && /nu.*inductie/i.test(woorden)) return ["hob"];
    if (q.key === "now" && !/later|volgend jaar|next year|toekomst/i.test(woorden))
      return GENOEMD.filter(([, r]) => r.test(woorden)).map(([type]) => type);
    if (q.key === "later" && /(?:later|volgend jaar).*laadpaal/i.test(woorden)) return ["ev"];
    return [];
  });
  /** De snelle route vraagt eerst of er iets bij komt. Pas bij ja staan alle apparaten er. */
  const [eerst, zetEerst] = useState(
    q.key === "now" && x.opmerking === snelleNotitie && lijst.length === 0,
  );
  const [fout, meld] = useState(false);

  const actief = useRef(false);
  const venster = useRef<{ sluit: () => void } | null>(null);
  useEffect(
    () => () => {
      actief.current = false;
      venster.current?.sluit();
    },
    [],
  );
  function geef(waarde: unknown, zin: string) {
    o.doe({ type: "met", actie: { type: "kast", key: q.key, waarde }, zin });
  }
  async function open() {
    if (actief.current) return;
    actief.current = true;
    meld(false);
    try {
      const { openKast } = await import("@/lib/sparky/kast/ontwerp/openKast.js");
      if (!actief.current) return;
      venster.current = openKast({
        plan: plan.current ?? oud?.plan ?? beginPlan(o),
        taal: o.taal,
        onWijzig: (p) => {
          plan.current = p;
          o.bewaarPlan();
        },
        vanaf: { 1: prices.groepenkast1Phase, 3: prices.groepenkast3Phase },
        onTerug: (p) => {
          actief.current = false;
          plan.current = p;
        },
        onBevestig: (p) => {
          actief.current = false;
          plan.current = p;
          // Een eigen naam of type is vrije tekst, dus daar geldt de gevaarregel ook.
          const eigen = p.devices.flatMap((d) => [d.type === "other" ? d.name : "", d.model ?? ""]);
          veilig(o, eigen.filter(Boolean).join(". "), () => geef(p, ontwerpZin(p, o.taal)));
        },
      });
    } catch {
      actief.current = false;
      meld(true);
    }
  }
  const knop = (label: string, value: unknown) => (
    <button key={label} onClick={() => geef(value, t(label))}>
      {t(label)}
    </button>
  );
  return (
    <Kaart
      taal={o.taal}
      kop={eerst ? (nl ? "Komt er nu iets bij?" : "Adding anything now?") : t(q.tekst)}
      uitleg={
        eerst
          ? nl
            ? "Bijvoorbeeld een laadpaal, inductiekookplaat of warmtepomp."
            : "For example an EV charger, induction hob or heat pump."
          : q.key === "route"
            ? nl
              ? "Een foto en één vraag zijn genoeg voor een vaste prijs."
              : "A photo and one question are enough for a fixed price."
            : q.key.startsWith("fase.")
              ? nl
                ? "Het staat vaak op het typeplaatje. Twijfel je, kies dan Weet ik niet."
                : "It's often on the label. Not sure? Pick I don't know."
              : undefined
      }
    >
      {fout && (
        <p role="alert">
          {nl
            ? "Het ontwerp kon niet openen. Probeer het opnieuw."
            : "The design could not be opened. Please try again."}
        </p>
      )}
      {q.key === "route" && /nu.*inductie.*(later|volgend jaar).*laadpaal/i.test(woorden) && (
        <p>
          Ik lees dat je nu op inductie wilt koken en later misschien een laadpaal wilt. Bij ‘Help
          mij kiezen’ kun je beide keuzes nog aanpassen. Later telt niet mee in de prijs.
        </p>
      )}
      {q.soort === "keuze" && (
        <div className="keuze">{q.keuzes.map((k) => knop(k.label, k.waarde))}</div>
      )}
      {q.soort === "aantal" && (
        <>
          <div className="kast-presets">
            {q.suggesties.map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={tekst === String(n)}
                onClick={() => geef(n, n + (nl ? " groepen" : " circuits"))}
              >
                {n}
              </button>
            ))}
          </div>
          <label className="kast-stepper">
            <span>{nl ? "Ander aantal" : "Other number"}</span>
            <span className="kast-step-ctrl">
              <button
                type="button"
                aria-label={nl ? "Minder groepen" : "Fewer circuits"}
                disabled={!/^[1-9]\d{0,2}$/.test(tekst) || Number(tekst) <= 1}
                onClick={() => set(String(Math.max(1, Number(tekst || "1") - 1)))}
              >
                −
              </button>
              <input
                type="number"
                aria-label={nl ? "Aantal groepen" : "Number of circuits"}
                inputMode="numeric"
                min="1"
                max="999"
                placeholder="…"
                value={tekst}
                onChange={(e) => set(e.target.value)}
              />
              <button
                type="button"
                aria-label={nl ? "Meer groepen" : "More circuits"}
                onClick={() =>
                  set(String(Math.min(999, /^[1-9]\d{0,2}$/.test(tekst) ? Number(tekst) + 1 : 1)))
                }
              >
                +
              </button>
            </span>
          </label>
          {/^[1-9]\d{0,2}$/.test(tekst) && (
            <div className="kn">
              <button
                type="button"
                className="ja"
                onClick={() => geef(Number(tekst), tekst + (nl ? " groepen" : " circuits"))}
              >
                {tekst} {nl ? (tekst === "1" ? "groep" : "groepen") : "circuits"}
              </button>
            </div>
          )}
          <button type="button" className="link" onClick={() => geef(null, t(q.onbekend))}>
            {t(q.onbekend)}
          </button>
        </>
      )}
      {eerst && q.soort === "meerdere" ? (
        <div className="keuze">
          <button type="button" onClick={() => zetEerst(false)}>
            {nl ? "Ja, er komt iets bij" : "Yes, I'm adding something"}
          </button>
          <button
            type="button"
            onClick={() => geef([], nl ? "Nee, er komt niets bij" : "No, nothing extra")}
          >
            {nl ? "Nee" : "No"}
          </button>
          <button type="button" className="zacht" onClick={() => geef(null, t(q.onbekend))}>
            {t(q.onbekend)}
          </button>
        </div>
      ) : null}
      {q.soort === "meerdere" && !eerst && (
        <>
          <p className="uitleg">
            {lijst.length > 0
              ? nl
                ? "Klopt je keuze? Pas aan of bevestig hieronder."
                : "Is this right? Change it or confirm below."
              : nl
                ? "Tik aan wat van toepassing is. Meerdere keuzes mogelijk."
                : "Tap everything that applies."}
          </p>
          <div className="kast-grid">
            {q.keuzes.map(({ waarde, label }) => {
              const aan = lijst.includes(waarde);
              return (
                <button
                  key={waarde}
                  type="button"
                  aria-pressed={aan}
                  onClick={() => kies(aan ? lijst.filter((v) => v !== waarde) : [...lijst, waarde])}
                >
                  <span>{t(label)}</span>
                  <i aria-hidden="true">
                    <Vink />
                  </i>
                </button>
              );
            })}
          </div>
          <div className="vast">
            {lijst.length > 0 && (
              <div className="kn">
                <button
                  type="button"
                  className="ja"
                  onClick={() =>
                    geef(
                      lijst,
                      lijst
                        .map((v) => t(q.keuzes.find((k) => k.waarde === v)?.label ?? ""))
                        .join(", "),
                    )
                  }
                >
                  {nl ? `Verder (${lijst.length} gekozen)` : `Next (${lijst.length} selected)`}
                </button>
              </div>
            )}
            <div className="kast-links">
              <button type="button" className="link" onClick={() => geef([], t(q.geen))}>
                {t(q.geen)}
              </button>
              <button type="button" className="link" onClick={() => geef(null, t(q.onbekend))}>
                {t(q.onbekend)}
              </button>
            </div>
          </div>
        </>
      )}
      {q.soort === "ontwerper" && (
        <div className="kn">
          <button type="button" className="ja" onClick={open}>
            {nl ? "Kast indelen" : "Arrange the box"}
          </button>
        </div>
      )}
      {q.soort === "tekst" && (
        <>
          <div className="formulier">
            <textarea
              className="los1"
              aria-label={nl ? "Opmerking" : "Note"}
              placeholder={
                nl
                  ? "Bijv. kabels liggen al in de muur of speciale wensen…"
                  : "E.g. cables are already in the wall, or special wishes…"
              }
              maxLength={3000}
              value={tekst}
              onChange={(e) => set(e.target.value)}
            />
          </div>
          <div className="kn">
            <button
              type="button"
              className="ja"
              onClick={() =>
                veilig(o, tekst, () =>
                  geef(tekst, tekst.trim() || (nl ? "Geen opmerkingen" : "No notes")),
                )
              }
            >
              {tekst.trim() ? (nl ? "Verder" : "Next") : nl ? "Geen opmerkingen" : "No notes"}
            </button>
          </div>
        </>
      )}
    </Kaart>
  );
}
