import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { T, type Taal, type Tekst } from "@/lib/sparky/contract";
import { DIENSTEN } from "@/lib/sparky/diensten";
import type { Stand, Stap } from "@/lib/sparky/gesprek";

/** De hoogte van het vorige vlak, zodat het volgende daaruit groeit. */
let vorige = 0;

/** Het ene witte vlak. Het groeit of krimpt vanuit het vorige, zodat het hetzelfde vlak lijkt. */
export function Vorm({ children, klasse = "" }: { children: ReactNode; klasse?: string }) {
  const el = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const e = el.current;
    if (!e) return;
    const nu = e.offsetHeight;
    if (
      vorige &&
      Math.abs(nu - vorige) > 4 &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      e.animate([{ height: `${vorige}px` }, { height: `${nu}px` }], {
        duration: 460,
        easing: "cubic-bezier(.3,.9,.25,1)",
      });
    const kijk = new ResizeObserver(() => {
      vorige = e.offsetHeight || vorige;
    });
    kijk.observe(e);
    return () => kijk.disconnect();
  }, []);
  return (
    <div ref={el} className={`kaart vorm ${klasse}`}>
      {children}
    </div>
  );
}

/* ---------- De korte zin onder het vlak ---------- */
const BIJ: Record<string, Tekst> = {
  waar: T("Tik op een vertrek", "Tap a room"),
  buren: T("Kijk even uit het raam", "Take a look outside"),
  merkt: T("Zo vinden we de oorzaak", "This helps us find the cause"),
  meterkast: T("Kijken mag, aanraken niet", "Look, but don't touch"),
  foto_meterkast: T("Eén foto scheelt vijf vragen", "One photo saves five questions"),
  foto_aansluiting: T("Eén foto scheelt vijf vragen", "One photo saves five questions"),
  foto_plek: T("Zo nemen we het juiste mee", "So we bring the right parts"),
  reden: T("Van oud naar veilig", "From old to safe"),
  wensen: T("Denk ook aan later", "Think ahead too"),
  groepen: T("Tellen mag, schatten ook", "Count, or guess"),
  fasen: T("Kijk, maar kom er niet aan", "Look, but don't touch"),
  situatie: T("Koken op stroom", "Cooking on electricity"),
  apparaat: T("Niet elke plaat is hetzelfde", "Not every hob is the same"),
  plek: T("Thuis opladen", "Charging at home"),
  afstand: T("Schatten is prima", "A guess is fine"),
  apparaten: T("Tik aan wat je kiest", "Tap what you choose"),
  tekening: T("Dan zit alles op de juiste plek", "So everything is in the right place"),
  planning: T("Wij eerst, dan de keuken", "Us first, then the kitchen"),
  vertrekken: T("Tik je vertrekken aan", "Tap your rooms"),
  werk: T("Een ruwe schets is genoeg", "A rough idea is enough"),
  fase: T("Eerst de leidingen, dan de muren", "Cables first, then the walls"),
  wat: T("Tel gerust ruim", "Count generously"),
  afwerking: T("Netjes, zoals jij het wilt", "Neat, the way you like it"),
};
const BIJ_STAP: Partial<Record<Stap, Tekst>> = {
  diensten: T("Kies wat het best past", "Pick what fits best"),
  opgelost: T("Zo zien we het graag", "Just how we like it"),
  uitkomst: T("Jij beslist, vooraf", "You decide, upfront"),
  wanneer: T("Jij kiest, kantoor bevestigt", "You choose, the office confirms"),
  dag: T("Kies wat jou past", "Pick what suits you"),
  tijd: T("Jij kiest, kantoor bevestigt", "You choose, the office confirms"),
  adres: T("Bijna klaar", "Almost done"),
  klaar: T("Wij regelen het licht", "We'll bring back the light"),
  nagevraagd: T("Liever eerlijk dan gokken", "Honest beats guessing"),
  antwoord: T("Vraag gerust door", "Feel free to ask more"),
};
export function Bijschrift({ g, taal }: { g: Stand; taal: Taal }) {
  // Bij een storing in de straat is er niets om blij mee te zijn.
  if (g.check?.vermoeden === "straat") return null;
  const zin =
    g.stap === "vraag"
      ? g.kamer && g.vraag === "waar"
        ? T("Wat licht blijft, werkt nog", "What stays lit still works")
        : BIJ[g.vraag ?? ""]
      : BIJ_STAP[g.stap];
  if (!zin) return null;
  return (
    <p className="bijschrift" key={zin.nl}>
      {zin[taal].split(" ").map((w, i) => (
        <span key={i} style={{ "--n": i } as CSSProperties}>
          {w}{" "}
        </span>
      ))}
    </p>
  );
}

/** Hoe meer Sparky weet, hoe harder de lamp brandt. */
export function lampsterkte(g: Stand): number {
  if (g.stap === "vraag" && g.dienst)
    return 0.1 + (0.5 * g.klaar.length) / Math.max(1, DIENSTEN[g.dienst].vragen.length);
  return (
    {
      check: 0.62,
      uitkomst: 0.74,
      wanneer: 0.8,
      dag: 0.84,
      tijd: 0.88,
      adres: 0.92,
      bewaard: 0.92,
      klaar: 1,
      opgelost: 1,
    }[g.stap as string] ?? 0.06
  );
}
