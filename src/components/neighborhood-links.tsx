import { Link } from "@tanstack/react-router";
import { MapPin, Zap } from "lucide-react";
import { locations } from "@/data/locations";

type Props = {
  title?: string;
  intro?: string;
  className?: string;
  includeEmergency?: boolean;
  lang?: "nl" | "en";
};

/**
 * Interne linkblok naar alle wijk- en regiopagina's + spoedpagina.
 * Verhoogt linkkracht naar diepere pagina's en helpt Google met crawlen/indexeren.
 */
export function NeighborhoodLinks({
  title = "Elektricien per wijk en regio",
  intro = "Kies uw wijk of regio voor lokale reactietijden, straten en buurt-specifieke informatie.",
  className = "",
  includeEmergency = true,
  lang = "nl",
}: Props) {
  const amsterdam = locations.filter((l) => l.region === "Amsterdam");
  const regio = locations.filter((l) => l.region === "Regio Amsterdam");

  const en = lang === "en";
  const localPath = (path: string) => {
    const matches: Record<string, string> = {
      "/elektricien-amsterdam-centrum": "/en-gb/electrician-amsterdam-centre",
      "/elektricien-amsterdam-zuid": "/en-gb/electrician-amsterdam-zuid",
      "/elektricien-amsterdam-west": "/en-gb/electrician-amsterdam-west",
      "/elektricien-amstelveen": "/en-gb/electrician-amstelveen",
    };
    return en ? matches[path] : path;
  };

  return (
    <section className={`border-y border-border bg-surface ${className}`}>
      <div className="mx-auto max-w-6xl px-4 section-y">
        <div className="mb-8">
          <h2 className="t-h2">{title}</h2>
          <p className="mt-3 measure t-body text-muted-foreground">{intro}</p>
        </div>

        {includeEmergency && (
          <Link
            to={en ? "/en-gb/spoed-elektricien-amsterdam" : "/spoed-elektricien-amsterdam"}
            className="mb-6 flex items-center justify-between gap-3 rounded-lg border-2 border-red-300 bg-red-50 px-5 py-4 transition hover:border-red-400 hover:bg-red-100"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-red-600 text-white">
                <Zap className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="font-semibold text-red-900 break-words">{en ? "Emergency electrician Amsterdam — 24/7" : "Spoed elektricien Amsterdam — 24/7"}</div>
                <div className="t-body text-red-800 break-words">
                  {en ? "Power cut, short circuit or smoke from the fuse box? View the emergency service." : "Stroomstoring, kortsluiting of rook uit de meterkast? Bekijk de spoedservice."}
                </div>
              </div>
            </div>
            <span aria-hidden className="shrink-0 text-red-700">→</span>
          </Link>
        )}

        <div>
          <h3 className="mb-3 t-meta font-semibold uppercase tracking-wide text-muted-foreground">
            Amsterdam
          </h3>
          <LocationCards items={amsterdam} hrefFor={(path) => localPath(path) ?? path} />
        </div>

        {regio.length > 0 && (
          <div className="mt-6">
            <h3 className="mb-3 t-meta font-semibold uppercase tracking-wide text-muted-foreground">
              {en ? "Amsterdam region" : "Regio Amsterdam"}
            </h3>
            <LocationCards items={regio} hrefFor={(path) => localPath(path) ?? path} />
          </div>
        )}
      </div>
    </section>
  );
}

/**
 * De kop erboven noemt al dat het om de elektricien gaat; de kaart zelf begint daarom met de
 * plaatsnaam en mag over meerdere regels lopen. De drie dwingende klassen zijn er omdat dit blok ook
 * binnen `Prose` staat: daar krijgt elke lijst een bolletje, inspringing en extra tussenruimte.
 */
function LocationCards({
  items,
  hrefFor,
}: {
  items: typeof locations;
  hrefFor: (path: string) => string;
}) {
  return (
    <ul className="grid min-w-0 list-none! gap-2 space-y-0! ps-0! sm:grid-cols-2 lg:grid-cols-3">
      {items.map((l) => (
        <li key={l.path} className="min-w-0">
          <a
            href={hrefFor(l.path)}
            className="group grid h-full min-h-11 min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-md border border-border bg-background px-3 py-2.5 transition hover:border-primary hover:bg-primary/5"
          >
            <MapPin aria-hidden className="h-4 w-4 shrink-0 text-primary" />
            <span className="min-w-0">
              <span className="block break-words font-medium group-hover:text-primary">
                {l.name}
              </span>
              {l.neighborhoods && l.neighborhoods.length > 0 && (
                <span className="block break-words t-meta text-muted-foreground">
                  {l.neighborhoods.slice(0, 3).join(" · ")}
                </span>
              )}
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
