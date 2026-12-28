import { useState } from "react";
import { Info } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type {
  Apparaat,
  Formulier,
  FormulierCijfers,
  Herkomst,
  StappenOverzicht,
} from "@/lib/stappen/contract";
import { STAP_NAMEN } from "@/lib/stappen/stappen";

const FORMULIER_NAAM: Record<Formulier, string> = {
  groepenkast: "Groepenkast",
  perilex: "Perilex",
  sparky: "Sparky",
};
const HERKOMST_NAAM: Record<Herkomst, string> = {
  ads: "Google Ads",
  organic: "Zoekmachine",
  direct: "Rechtstreeks",
  referral: "Andere website",
  other_ads: "Andere advertentie",
};
const APPARAAT_NAAM: Record<Apparaat, string> = {
  mobile: "Telefoon",
  tablet: "Tablet",
  desktop: "Computer",
};
/** Onder dit aantal zegt een percentage meer over toeval dan over het formulier. */
const GENOEG = 30;

const aantal = (n: number) => n.toLocaleString("nl-NL");
const deel = (n: number, van: number) => (van > 0 ? `${Math.round((n / van) * 100)}%` : "–");
function duur(seconden: number | null): string {
  if (seconden == null) return "–";
  if (seconden < 60) return `${Math.round(seconden)} sec`;
  const minuten = Math.floor(seconden / 60);
  const rest = Math.round(seconden % 60);
  return rest ? `${minuten} min ${rest} sec` : `${minuten} min`;
}
/** Kalenderdag uit de database (jjjj-mm-dd): zonder tijdzone, dus als UTC tonen. */
const dagTekst = (dag: string) =>
  new Date(`${dag}T00:00:00Z`).toLocaleDateString("nl-NL", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
const stapNaam = (formulier: Formulier, code: string) =>
  (STAP_NAMEN[formulier] as Record<string, string>)[code] ?? code;

function Tegel({ naam, waarde, uitleg }: { naam: string; waarde: string; uitleg: string }) {
  return (
    <Card className="p-4">
      <p className="text-sm text-muted-foreground">{naam}</p>
      <p className="mt-1 text-2xl font-bold">{waarde}</p>
      <p className="mt-1 text-xs text-muted-foreground">{uitleg}</p>
    </Card>
  );
}

function Stappen({ cijfers }: { cijfers: FormulierCijfers }) {
  const meeste = Math.max(0, ...cijfers.stappen.map((s) => s.gestopt));
  return (
    <Card className="p-4 md:p-5">
      <h2 className="text-lg font-semibold">Waar mensen stoppen</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        De balk toont hoeveel van de starters deze stap zagen.
        {cijfers.formulier === "groepenkast" &&
          " Wie op de pagina al een pakket koos, slaat de stap Pakket over."}
      </p>
      <ol className="mt-4 divide-y divide-border">
        {cijfers.stappen.map((stap) => (
          <li key={stap.code} className="py-3">
            <div className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 font-medium">{stapNaam(cijfers.formulier, stap.code)}</span>
              <span className="shrink-0 text-sm tabular-nums">
                {aantal(stap.bereikt)}{" "}
                <span className="text-muted-foreground">
                  ({deel(stap.bereikt, cijfers.gestart)})
                </span>
              </span>
            </div>
            <div className="mt-1.5 h-3 rounded-r bg-muted" aria-hidden>
              <div
                className="h-full rounded-r bg-primary"
                style={{
                  width: `${cijfers.gestart ? Math.min(100, (stap.bereikt / cijfers.gestart) * 100) : 0}%`,
                }}
              />
            </div>
            <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
              <span
                className={
                  stap.gestopt > 0 && stap.gestopt === meeste
                    ? "font-semibold text-foreground"
                    : undefined
                }
              >
                {aantal(stap.gestopt)} gestopt
                {stap.gestopt > 0 && ` (${deel(stap.gestopt, stap.bereikt)})`}
                {stap.gestopt > 0 && stap.gestopt === meeste && " · meeste uitval"}
              </span>
              <span>{aantal(stap.voltooid)} afgemaakt</span>
              <span>meestal {duur(stap.mediaanSeconden)}</span>
            </p>
          </li>
        ))}
      </ol>
    </Card>
  );
}

function PerDag({ dagen }: { dagen: FormulierCijfers["perDag"] }) {
  const hoogste = Math.max(1, ...dagen.map((d) => d.gestart));
  const eerste = dagen[0];
  const laatste = dagen.at(-1);
  if (!eerste || !laatste) return null;
  return (
    <Card className="p-4 md:p-5">
      <h2 className="text-lg font-semibold">Per startdag</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Een aanvraag telt op de dag dat iemand begon, ook als die later is verzonden.
      </p>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <span className="flex items-center gap-1.5">
          <span className="size-3 rounded-sm bg-primary" aria-hidden /> Verzonden
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-3 rounded-sm bg-primary/30" aria-hidden /> Gestart, niet verzonden
        </span>
        <span className="ml-auto text-muted-foreground">hoogste dag: {aantal(hoogste)}</span>
      </div>
      <div className="mt-3 flex h-32 items-end gap-px border-b border-border" aria-hidden>
        {dagen.map((d) => (
          <div
            key={d.dag}
            title={`${dagTekst(d.dag)}: ${d.gestart} gestart, ${d.verzonden} verzonden`}
            className="flex h-full min-w-0 flex-1 flex-col justify-end gap-px hover:bg-muted"
          >
            <div
              className="rounded-t-sm bg-primary/30"
              style={{ height: `${(Math.max(0, d.gestart - d.verzonden) / hoogste) * 100}%` }}
            />
            <div className="bg-primary" style={{ height: `${(d.verzonden / hoogste) * 100}%` }} />
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-xs text-muted-foreground" aria-hidden>
        <span>{dagTekst(eerste.dag)}</span>
        <span>{dagTekst(laatste.dag)}</span>
      </div>
      <details className="mt-3">
        <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium text-primary">
          Bekijk de cijfers per dag
        </summary>
        <table className="w-full text-sm tabular-nums">
          <thead>
            <tr className="border-b text-left text-muted-foreground">
              <th className="py-2 font-medium">Dag</th>
              <th className="py-2 text-right font-medium">Gestart</th>
              <th className="py-2 text-right font-medium">Verzonden</th>
            </tr>
          </thead>
          <tbody>
            {[...dagen].reverse().map((d) => (
              <tr key={d.dag} className="border-b border-border">
                <td className="py-2">{dagTekst(d.dag)}</td>
                <td className="py-2 text-right">{aantal(d.gestart)}</td>
                <td className="py-2 text-right">{aantal(d.verzonden)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </Card>
  );
}

function Verdeling({
  titel,
  rijen,
}: {
  titel: string;
  rijen: { naam: string; gestart: number; verzonden: number }[];
}) {
  return (
    <Card className="p-4 md:p-5">
      <h2 className="text-lg font-semibold">{titel}</h2>
      {rijen.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">Nog geen gegevens.</p>
      ) : (
        <table className="mt-2 w-full text-sm tabular-nums">
          <thead>
            <tr className="border-b text-left text-muted-foreground">
              <th className="py-2 font-medium">
                <span className="sr-only">{titel}</span>
              </th>
              <th className="py-2 pl-2 text-right font-medium">Gestart</th>
              <th className="py-2 pl-2 text-right font-medium">Verzonden</th>
            </tr>
          </thead>
          <tbody>
            {rijen.map((rij) => (
              <tr key={rij.naam} className="border-b border-border last:border-0">
                <td className="py-2">{rij.naam}</td>
                <td className="py-2 pl-2 text-right">{aantal(rij.gestart)}</td>
                <td className="py-2 pl-2 text-right">
                  {aantal(rij.verzonden)}{" "}
                  <span className="text-muted-foreground">
                    ({deel(rij.verzonden, rij.gestart)})
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Card>
  );
}

/** Eén formulier in één schermversie. Alleen tonen: alle tellingen komen van de server. */
function Cijfers({ cijfers }: { cijfers: FormulierCijfers }) {
  return (
    <div className="space-y-4">
      {cijfers.gestart < GENOEG && (
        <p className="flex items-start gap-2 text-sm text-muted-foreground">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
          Nog weinig bezoekers gemeten. Trek pas conclusies vanaf ongeveer {GENOEG} starters.
        </p>
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tegel
          naam="Gestart"
          waarde={aantal(cijfers.gestart)}
          uitleg={`${aantal(cijfers.bezig)} nog bezig`}
        />
        <Tegel
          naam="Verzonden"
          waarde={aantal(cijfers.verzonden)}
          uitleg={`${deel(cijfers.verzonden, cijfers.gestart)} van de starters`}
        />
        <Tegel
          naam="Gestopt"
          waarde={aantal(cijfers.afgehaakt)}
          uitleg="24 uur niets meer gedaan"
        />
        <Tegel
          naam="Tijd tot verzenden"
          waarde={duur(cijfers.mediaanSeconden)}
          uitleg="de helft is sneller"
        />
      </div>
      <p className="text-sm text-muted-foreground">
        {aantal(cijfers.doorverwezen)} kozen voor bellen of een andere route. Bij{" "}
        {aantal(cijfers.metFout)} mislukte het verzenden minstens één keer.
      </p>
      <Stappen cijfers={cijfers} />
      <PerDag dagen={cijfers.perDag} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Verdeling
          titel="Waar ze vandaan komen"
          rijen={cijfers.herkomst.map((r) => ({
            ...r,
            naam: r.herkomst ? HERKOMST_NAAM[r.herkomst] : "Onbekend",
          }))}
        />
        <Verdeling
          titel="Apparaat"
          rijen={cijfers.apparaat.map((r) => ({
            ...r,
            naam: r.apparaat ? APPARAAT_NAAM[r.apparaat] : "Onbekend",
          }))}
        />
      </div>
      <p className="text-sm text-muted-foreground">
        “Onbekend” zijn vooral bezoekers die geen toestemming gaven. Van hen tellen alleen de
        stappen mee.
      </p>
    </div>
  );
}

export function StappenOverzichtScherm({ overzicht }: { overzicht: StappenOverzicht }) {
  const [keuze, setKeuze] = useState<string | null>(null);
  const lijst = overzicht.formulieren.map((f) => ({
    cijfers: f,
    sleutel: `${f.formulier}:${f.versie}`,
    naam:
      overzicht.formulieren.filter((x) => x.formulier === f.formulier).length > 1
        ? `${FORMULIER_NAAM[f.formulier]} (${f.versie})`
        : FORMULIER_NAAM[f.formulier],
  }));
  const gekozen = lijst.find((x) => x.sleutel === keuze) ?? lijst[0];

  return (
    <div className="space-y-4">
      {!overzicht.actief && (
        <Card className="p-4">
          <p className="font-semibold">De meting staat uit</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Er komen geen nieuwe cijfers bij. Eerder gemeten cijfers blijven hieronder zichtbaar.
          </p>
        </Card>
      )}
      {overzicht.eersteMeting && (
        <p className="text-sm text-muted-foreground">
          Gemeten sinds{" "}
          {new Date(overzicht.eersteMeting).toLocaleDateString("nl-NL", {
            day: "numeric",
            month: "long",
            year: "numeric",
            timeZone: "Europe/Amsterdam",
          })}
          .
        </p>
      )}
      {gekozen ? (
        <>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Formulier">
            {lijst.map((x) => (
              <Button
                key={x.sleutel}
                type="button"
                variant={x === gekozen ? "default" : "outline"}
                aria-pressed={x === gekozen}
                className="min-h-11"
                onClick={() => setKeuze(x.sleutel)}
              >
                {x.naam}
              </Button>
            ))}
          </div>
          <Cijfers cijfers={gekozen.cijfers} />
        </>
      ) : (
        <Card className="p-4">
          <p className="font-semibold">Nog geen metingen in deze periode</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Zodra iemand een formulier opent, verschijnen de stappen hier.
          </p>
        </Card>
      )}
    </div>
  );
}
