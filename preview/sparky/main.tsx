import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import { Kantoor } from "@/components/sparky/kantoor";
import { Sparky, type SparkyHandvat } from "@/components/sparky/sparky";
import type { Antwoorden, Dienst, Taal } from "@/lib/sparky/contract";
import { DIENSTEN } from "@/lib/sparky/diensten";
import { heelHuisUit } from "@/lib/sparky/diensten/storing";
import type { Actie } from "@/lib/sparky/gesprek";
import { overDagen } from "@/lib/sparky/moment";
import { maakProefdienst } from "@/lib/sparky/proefdienst";
import { EN } from "./engels.js";
import onderkant from "./onderkant.html?raw";
import "./preview.css";

const keuze = (code: string) => ({ soort: "keuze" as const, code });
const foto = { soort: "foto" as const, overgeslagen: true };
const waar = (kamer: "keuken" | "washok", ...apparaten: ("vaatwasser" | "wasmachine")[]) => ({
  soort: "huis" as const,
  alles: false,
  plekken: [{ kamer, alles: false, apparaten, anders: "" }],
});
const dienst = (d: Dienst, ingevuld: Antwoorden = {}): Actie => ({
  type: "dienst",
  dienst: d,
  ingevuld,
});
const wasmachine: Antwoorden = {
  waar: waar("washok", "wasmachine"),
  merkt: keuze("slaat"),
  foto_meterkast: foto,
};
const kast: Antwoorden = {
  reden: keuze("te_weinig"),
  wensen: { soort: "meer", codes: ["koken", "zon"] },
  groepen: keuze("tot_8"),
  fasen: keuze("een"),
};
const naarCheck: Actie[] = [dienst("storing", wasmachine)];
const naarPrijs: Actie[] = [
  ...naarCheck,
  {
    type: "advies",
    advies: {
      tekst:
        "Ik heb je antwoorden bekeken. Waarschijnlijk lekt er stroom weg via de wasmachine.\n\nTrek de stekkers op die groep eruit en zet de groep één keer terug. Valt hij weer uit, laat hem dan uit.",
      knoppen: ["Het werkt weer", "Nog steeds niet"],
      eersteLostOp: true,
    },
  },
  {
    type: "met",
    zin: "Nog steeds niet",
    actie: { type: "check", vermoeden: "lek", antwoord: 1, klaar: false },
  },
];
const naarWanneer: Actie[] = [...naarPrijs, { type: "verder" }];
const naarDag: Actie[] = [...naarWanneer, { type: "naar", stap: "dag" }];
const naarTijd: Actie[] = [...naarWanneer, { type: "dag", datum: overDagen(1) }];
const naarAdres: Actie[] = [
  ...naarTijd,
  { type: "voorkeur", voorkeur: { soort: "datum", datum: overDagen(1), blok: "10-12" } },
];
const VOORBEELD = {
  postcode: "1053 MV",
  huisnummer: "12",
  straat: "Voorbeeldstraat",
  plaats: "Amsterdam",
  naam: "Sam de Vries",
  telefoon: "06 12 34 56 78",
  whatsapp: true,
};

const SCHERMEN: [string, [string, Actie[], boolean?][]][] = [
  [
    "Begin",
    [
      ["Beginscherm", []],
      ["Gevaar", [{ type: "naar", stap: "gevaar" }]],
      ["Alle diensten", [{ type: "naar", stap: "diensten" }]],
      ["Vraag aan kantoor", [{ type: "naar", stap: "kantoorvraag" }]],
    ],
  ],
  [
    "Storing",
    [
      ["Het huis", [dienst("storing")]],
      ["Keuken van dichtbij", [dienst("storing"), { type: "kamer", kamer: "keuken" }]],
      ["Hele huis zonder stroom", [dienst("storing", heelHuisUit())]],
      ["Wat merk je?", [dienst("storing", { waar: waar("keuken", "vaatwasser") })]],
      ["In de meterkast", [dienst("storing"), { type: "kamer", kamer: "meterkast" }]],
      [
        "Foto vragen",
        [dienst("storing", { waar: waar("keuken", "vaatwasser"), merkt: keuze("niks") })],
      ],
      ["Elektricien kijkt mee", naarCheck],
      ["Opgelost", [...naarCheck, { type: "check", vermoeden: "lek", antwoord: 0, klaar: true }]],
      [
        "Storing in de straat",
        [dienst("storing", heelHuisUit()), { type: "antwoord", antwoord: keuze("ook") }],
      ],
    ],
  ],
  [
    "Klussen, eerste vraag",
    (Object.keys(DIENSTEN) as Dienst[])
      .filter((d) => d !== "storing")
      .map((d) => [DIENSTEN[d].naam.nl, [dienst(d)]]),
  ],
  [
    "Prijs of offerte",
    [
      ["Storing", naarPrijs],
      [
        "Groepenkast met extra's",
        [
          dienst("groepenkast", {
            ...kast,
            foto_meterkast: { soort: "foto", overgeslagen: false },
          }),
        ],
      ],
      ["Groepenkast met schouw", [dienst("groepenkast", { ...kast, foto_meterkast: foto })]],
      [
        "Kookplaat, vaste prijs",
        [
          dienst("perilex", {
            situatie: keuze("connect_existing"),
            geschikt: keuze("yes"),
            apparaat: { soort: "tekst", tekst: "Bosch PXE651" },
            foto_aansluiting: foto,
            wanneer_nodig: keuze("standard"),
          }),
        ],
      ],
      [
        "Laadpaal",
        [
          dienst("laadpaal", {
            plek: keuze("oprit"),
            gekozen: keuze("nee"),
            afstand: keuze("binnen"),
            fasen: keuze("drie"),
            foto_meterkast: foto,
          }),
        ],
      ],
      [
        "Verbouwing",
        [
          dienst("renovatie", {
            vertrekken: { soort: "huis", alles: true, plekken: [] },
            woning: keuze("huis"),
            werk: { soort: "meer", codes: ["bedrading"] },
            fase: keuze("muren_open"),
            tekening: foto,
          }),
        ],
      ],
    ],
  ],
  [
    "Afronden",
    [
      ["Wanneer", naarWanneer],
      ["Welke dag", naarDag],
      ["Hoe laat", naarTijd],
      ["Adres, leeg", naarAdres],
      ["Adres, ingevuld", naarAdres, true],
      ["Aanvraag binnen", [...naarAdres, { type: "naar", stap: "klaar" }], true],
    ],
  ],
];

const ZINNEN = [
  "Ik heb in een deel van mijn woning geen stroom",
  "Het hele huis heeft geen stroom",
  "De vaatwasser in de keuken doet niks",
  "De wasmachine gaat aan en alles valt uit",
  "Wat kost een groepenkast?",
  "Wat kost een storing?",
  "Waar werken jullie?",
];

const proef = maakProefdienst();
const PLAAT: Record<string, Dienst> = {
  koken: "perilex",
  kast: "groepenkast",
  laadpaal: "laadpaal",
};

function App() {
  const [taal, zetTaal] = useState<Taal>("nl");
  const [blad, zetBlad] = useState<"site" | "schermen" | "kantoor">("site");
  const stand = useSyncExternalStore(proef.volg, proef.lees);
  const sparky = useRef<SparkyHandvat>(null);
  const home = useRef<HTMLDivElement>(null);
  const html = useMemo(() => ({ __html: onderkant }), []);
  const nieuw =
    stand.aanvragen.filter((a) => !a.gezien).length +
    stand.vragen.filter((v) => !v.antwoord).length;

  useEffect(() => {
    document.documentElement.lang = taal;
    if (!home.current) return;
    const w = document.createTreeWalker(home.current, NodeFilter.SHOW_TEXT);
    const boek = EN as Record<string, string>;
    for (
      let n = w.nextNode() as (Text & { nl?: string }) | null;
      n;
      n = w.nextNode() as (Text & { nl?: string }) | null
    ) {
      if (n.parentElement?.closest("style,blockquote")) continue;
      n.nl ??= n.data;
      const k = n.nl.trim();
      if (k)
        n.data = n.nl.replace(k, () =>
          taal === "en" ? (boek[k.replace(/\u00a0/g, " ")] ?? k) : k,
        );
    }
  }, [taal]);

  const tik = (e: React.MouseEvent) => {
    const x = (e.target as Element).closest<HTMLElement>("[data-do]");
    if (!x) return;
    const [soort = ""] = (x.dataset.v ?? "").split("|");
    const doe = x.dataset.do;
    if (doe === "gevaar2") return sparky.current?.open([{ type: "naar", stap: "gevaar" }]);
    if (doe === "bel" || doe === "open" || !soort) return sparky.current?.open();
    if (PLAAT[soort]) return sparky.current?.open([dienst(PLAAT[soort])]);
    sparky.current?.open([
      /wasmachine/.test(x.dataset.v ?? "") ? dienst("storing", wasmachine) : dienst("storing"),
    ]);
  };

  return (
    <>
      <div className="proefbalk">
        <span>Preview, er wordt niets verstuurd</span>
        <button
          onClick={() => {
            zetBlad(blad === "schermen" ? "site" : "schermen");
            scrollTo(0, 0);
          }}
        >
          {blad === "schermen" ? "Website" : "Schermen"}
        </button>
        <button
          onClick={() => {
            zetBlad(blad === "kantoor" ? "site" : "kantoor");
            scrollTo(0, 0);
          }}
        >
          {blad === "kantoor" ? "Website" : "Kantoor"}
          {blad !== "kantoor" && nieuw ? <b>{nieuw}</b> : null}
        </button>
      </div>
      {blad === "kantoor" ? (
        <Kantoor stand={stand} proef={proef} sluit={() => zetBlad("site")} />
      ) : null}
      {blad === "schermen" ? (
        <div className="sparky schermlijst">
          <div>
            <h1>Alle schermen</h1>
            <p>
              Tik een scherm aan. Je kunt daar gewoon verder klikken. Sluiten brengt je hier terug.
            </p>
          </div>
          <div>
            <h2>Sparky bouwt mee</h2>
            <div className="pillen">
              {ZINNEN.map((z) => (
                <button key={z} onClick={() => sparky.current?.open([], undefined, z)}>
                  {z}
                </button>
              ))}
            </div>
          </div>
          {SCHERMEN.map(([kop, lijst]) => (
            <div key={kop}>
              <h2>{kop}</h2>
              <div className="pillen">
                {lijst.map(([naam, acties, ingevuld]) => (
                  <button
                    key={naam}
                    onClick={() => sparky.current?.open(acties, ingevuld ? VOORBEELD : undefined)}
                  >
                    {naam}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <div>
            <h2>Als het misgaat</h2>
            <div className="pillen">
              <button
                onClick={() => {
                  proef.laatMislukken();
                  sparky.current?.open(naarAdres, VOORBEELD);
                }}
              >
                Versturen mislukt één keer
              </button>
            </div>
          </div>
        </div>
      ) : null}
      <div className={blad === "site" ? "" : "weg"}>
        <Sparky ref={sparky} taal={taal} opTaal={zetTaal} dienst={proef.dienst} opBel={() => {}} />
        <div className="sparky" ref={home} onClick={tik} dangerouslySetInnerHTML={html} />
      </div>
    </>
  );
}
createRoot(document.getElementById("app")!).render(<App />);
