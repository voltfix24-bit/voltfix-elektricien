import { useEffect, useRef } from "react";
import { kamers, type Antwoord, type Apparaat, type Kamer, type Taal } from "@/lib/sparky/contract";
import { KAMERS } from "@/lib/sparky/huis";
import {
  APPARAAT_TEKENING,
  HEEL_HUIS,
  KAMER_TEKENING,
  uitsnedeVan,
  type Uitsnede,
} from "@/lib/sparky/tekening";

type Props = {
  taal: Taal;
  antwoord: Extract<Antwoord, { soort: "huis" }>;
  /** Het vertrek waarop is ingezoomd. */
  kamer: Kamer | null;
  /** kapot: aangetikt gaat donker. wens: aangetikt licht op. */
  stand: "kapot" | "wens";
  kiesbaar: readonly Kamer[];
  opKamer?: (k: Kamer) => void;
  opApparaat?: (a: Apparaat) => void;
};

function Apparaatje({
  a,
  x,
  y,
  klasse,
  opTik,
}: {
  a: Apparaat;
  x: number;
  y: number;
  klasse: string;
  opTik?: () => void;
}) {
  const [b, h, svg] = APPARAAT_TEKENING[a];
  return (
    <g
      className={`ap ${klasse}`}
      transform={`translate(${x} ${y})`}
      onClick={opTik}
      data-tik={opTik ? "" : undefined}
    >
      <rect x="-4" y="-4" width={b + 8} height={h + 8} fill="transparent" />
      <g dangerouslySetInnerHTML={{ __html: svg }} />
    </g>
  );
}

export function Huis({ taal, antwoord, kamer, stand, kiesbaar, opKamer, opApparaat }: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const zicht = useRef<Uitsnede | null>(null);

  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    const naar = uitsnedeVan(kamer);
    const van = zicht.current ?? (kamer ? HEEL_HUIS : naar);
    zicht.current = naar;
    const zet = (b: readonly number[]) => {
      el.setAttribute("viewBox", b.join(" "));
      el.style.aspectRatio = `${b[2]}/${b[3]}`;
    };
    if (van.join() === naar.join() || matchMedia("(prefers-reduced-motion:reduce)").matches)
      return zet(naar);
    let raf = 0;
    const begin = performance.now();
    zet(van);
    const stap = (nu: number) => {
      const p = Math.min(1, Math.max(0, (nu - begin) / 620));
      const e = p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2;
      zet(van.map((v, i) => v + (naar[i] - v) * e));
      if (p < 1) raf = requestAnimationFrame(stap);
    };
    raf = requestAnimationFrame(stap);
    return () => {
      cancelAnimationFrame(raf);
      zet(naar);
    };
  }, [kamer]);

  const ietsGekozen = antwoord.alles || antwoord.plekken.length > 0;
  return (
    <svg
      ref={svg}
      className={`huis ${stand}${kamer ? " in" : ""}`}
      role={kamer ? undefined : "group"}
      aria-hidden={kamer ? true : undefined}
      aria-label={taal === "nl" ? "Huis met vertrekken" : "House with rooms"}
    >
      <defs>
        <radialGradient id="sparky-gloed" cx=".5" cy="0" r="1">
          <stop offset="0" stopColor="#FFC928" stopOpacity=".75" />
          <stop offset="1" stopColor="#FFD95A" stopOpacity="0" />
        </radialGradient>
      </defs>
      {kamers.map((k, i) => {
        const [x, y, wand, lamp, naam, dingen, meubels] = KAMER_TEKENING[k];
        const plek = antwoord.plekken.find((p) => p.kamer === k);
        const alles = antwoord.alles && k !== "buiten";
        const gekozen = alles || Boolean(plek);
        const uit =
          stand === "kapot" &&
          (alles ||
            (kamer === k ? Boolean(plek?.alles || plek?.apparaten.includes("licht")) : gekozen));
        const dof = stand === "wens" && !kamer && ietsGekozen && !gekozen;
        const tikbaar = !kamer && Boolean(opKamer) && kiesbaar.includes(k);
        const klasseVan = (a: Apparaat) => {
          const erbij = Boolean(plek?.apparaten.includes(a));
          if (stand === "wens") return kamer === k && !erbij ? "dof" : "";
          return alles || erbij || (a === "licht" && uit) ? "uit" : "";
        };
        const tik = (a: Apparaat) =>
          kamer === k && opApparaat && KAMERS[k].apparaten.includes(a)
            ? () => opApparaat(a)
            : undefined;
        const label = KAMERS[k].naam[taal];
        return (
          <g
            key={k}
            className={`rm${uit ? " uit" : ""}${dof ? " dof" : ""}${stand === "wens" && gekozen && !kamer ? " gekozen" : ""}`}
            style={{ "--i": i } as React.CSSProperties}
            transform={`translate(${x} ${y})`}
            {...(tikbaar
              ? {
                  role: "button",
                  tabIndex: 0,
                  "aria-pressed": gekozen,
                  "aria-label": label,
                  onClick: () => opKamer?.(k),
                  onKeyDown: (e: React.KeyboardEvent) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      opKamer?.(k);
                    }
                  },
                }
              : {})}
          >
            {wand ? (
              <g dangerouslySetInnerHTML={{ __html: wand }} />
            ) : (
              <rect className="wand" width="160" height="82" />
            )}
            {lamp ? (
              <path
                className="kegel"
                d={`M${lamp - 8} 17h16l${k === "zolder" ? 44 : 38} 65H${lamp - 46}z`}
              />
            ) : null}
            <g className="meub" dangerouslySetInnerHTML={{ __html: meubels }} />
            {(Object.entries(dingen) as [Apparaat, [number, number]][]).map(([a, [ax, ay]]) => (
              <Apparaatje key={a} a={a} x={ax} y={ay} klasse={klasseVan(a)} opTik={tik(a)} />
            ))}
            {lamp ? (
              <Apparaatje
                a="licht"
                x={lamp - 10}
                y={0}
                klasse={klasseVan("licht")}
                opTik={tik("licht")}
              />
            ) : null}
            <text x={naam[0]} y={naam[1]}>
              {label}
            </text>
          </g>
        );
      })}
      <path
        className="muur"
        d="M6 334V70H40V52H72V34H108V18H146V6H194V18H232V34H268V52H300V70H334V334zM6 88H334M6 170H334M6 252H334M170 88V334"
      />
    </svg>
  );
}
