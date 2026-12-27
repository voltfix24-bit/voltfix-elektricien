import { useState } from "react";
import { DIENSTEN } from "@/lib/sparky/diensten";
import { vulIn, type Kennis } from "@/lib/sparky/kennisbank";
import type { Proef, ProefStand, ProefVraag } from "@/lib/sparky/proefdienst";
import { kenmerkVan, ROUTE, werkbonRegels } from "@/lib/sparky/werkbon";
import { Bon } from "./schermen";
import "./sparky.css";

/** Eenvoudig scherm voor kantoor: aanvragen, vragen van klanten en antwoorden die Sparky zelf mag geven. */
const TABS = ["Aanvragen", "Vragen", "Antwoorden"] as const;
type Tab = (typeof TABS)[number];
const tijd = (d: Date) =>
  new Intl.DateTimeFormat("nl-NL", { hour: "2-digit", minute: "2-digit" }).format(d);

export function Kantoor({
  stand,
  proef,
  sluit,
}: {
  stand: ProefStand;
  proef: Proef;
  sluit: () => void;
}) {
  const openVragen = stand.vragen.filter((v) => !v.antwoord);
  const [tab, zetTab] = useState<Tab>(
    openVragen.length && !stand.aanvragen.length ? "Vragen" : "Aanvragen",
  );
  const [open, zetOpen] = useState<string | null>(null);
  const aantal: Record<Tab, number> = {
    Aanvragen: stand.aanvragen.filter((a) => !a.gezien).length,
    Vragen: openVragen.length,
    Antwoorden: stand.kennis.filter((k) => !k.akkoord).length,
  };
  const aanvraag = stand.aanvragen.find((a) => a.id === open);
  return (
    <div className="sparky kantoor" lang="nl">
      <header className="top">
        <h1>Kantoor</h1>
        <button onClick={sluit}>Sluiten</button>
      </header>
      <nav className="tabs">
        {TABS.map((x) => (
          <button
            key={x}
            aria-pressed={tab === x}
            onClick={() => {
              zetTab(x);
              zetOpen(null);
            }}
          >
            {x}
            {aantal[x] ? <b>{aantal[x]}</b> : null}
          </button>
        ))}
      </nav>
      <div className="lijst">
        {tab === "Aanvragen" && aanvraag ? (
          <section className="kaart">
            <h2>Aanvraag {aanvraag.nummer}</h2>
            <Bon
              regels={[
                ["Kenmerk", kenmerkVan(aanvraag.id)],
                ...werkbonRegels(aanvraag.werkbon, aanvraag.contact, aanvraag.fotos),
              ]}
            />
            {aanvraag.fotos.length ? (
              <ul className="fotos">
                {aanvraag.fotos.map((f) => (
                  <li key={f.id}>
                    {f.pdf ? <span>{f.naam}</span> : <img src={f.url} alt="Foto van de klant" />}
                  </li>
                ))}
              </ul>
            ) : null}
            <div className="kn">
              <button onClick={() => zetOpen(null)}>Terug naar de lijst</button>
            </div>
          </section>
        ) : null}
        {tab === "Aanvragen" && !aanvraag ? (
          stand.aanvragen.length ? (
            stand.aanvragen.map((a) => (
              <button
                key={a.id}
                className="rij"
                onClick={() => {
                  zetOpen(a.id);
                  proef.gezien(a.id);
                }}
              >
                <span>
                  <b>
                    {a.werkbon.dienst === "storing"
                      ? "Storing"
                      : DIENSTEN[a.werkbon.dienst].naam.nl}
                  </b>
                  <small>
                    {a.contact.naam}, {a.contact.plaats}. {ROUTE[a.werkbon.getoond.route]}.
                  </small>
                </span>
                <small>{a.gezien ? tijd(a.op) : "Nieuw"}</small>
              </button>
            ))
          ) : (
            <p className="leeg">Nog geen aanvragen. Doe er een via Sparky, dan zie je hem hier.</p>
          )
        ) : null}
        {tab === "Vragen" ? (
          openVragen.length ? (
            openVragen.map((v) => (
              <VraagKaart
                key={v.id}
                v={v}
                stuur={(a, onthoud) => proef.beantwoord(v.id, a, onthoud)}
              />
            ))
          ) : (
            <p className="leeg">Alle vragen zijn beantwoord.</p>
          )
        ) : null}
        {tab === "Antwoorden" ? (
          stand.kennis.length ? (
            <KennisLijst kennis={stand.kennis} proef={proef} />
          ) : (
            <p className="leeg">Sparky heeft nog niets geleerd.</p>
          )
        ) : null}
      </div>
    </div>
  );
}

function VraagKaart({
  v,
  stuur,
}: {
  v: ProefVraag;
  stuur: (antwoord: string, onthoud: boolean) => void;
}) {
  const [tekst, zetTekst] = useState("");
  const [onthoud, zetOnthoud] = useState(false);
  return (
    <form
      className="kaart"
      onSubmit={(e) => {
        e.preventDefault();
        if (tekst.trim()) stuur(tekst.trim(), onthoud);
      }}
    >
      <h2>{v.tekst}</h2>
      <p className="stil">
        {tijd(v.op)}
        {v.kenmerk ? `, ${v.kenmerk}` : ""}
        {v.taal === "en" ? ", antwoord in het Engels" : ""}
      </p>
      <textarea
        className="los1"
        aria-label="Jouw antwoord"
        placeholder="Jouw antwoord"
        maxLength={800}
        value={tekst}
        onChange={(e) => zetTekst(e.target.value)}
      />
      <label className="schakel">
        <span>Voorstellen als vast antwoord van Sparky</span>
        <input
          type="checkbox"
          role="switch"
          checked={onthoud}
          onChange={(e) => zetOnthoud(e.target.checked)}
        />
      </label>
      <div className="kn">
        <button className="ja" disabled={!tekst.trim()}>
          Stuur naar de klant
        </button>
      </div>
    </form>
  );
}

/** Per onderwerp, zodat je op een telefoon niet door alles heen hoeft. */
function KennisLijst({ kennis, proef }: { kennis: Kennis[]; proef: Proef }) {
  const onderwerpen = [...new Set(kennis.map((k) => k.onderwerp))];
  const klaar = kennis.filter((k) => k.akkoord).length;
  return (
    <>
      <p className="stil">
        {klaar} van {kennis.length} akkoord. Een voorstel zegt Sparky nog niet. Dit is een proef:
        sluit je de pagina, dan begint alles weer als voorstel.
      </p>
      {onderwerpen.map((naam) => {
        const lijst = kennis.filter((k) => k.onderwerp === naam);
        return (
          <details key={naam} className="onderwerp">
            <summary>
              <b>{naam}</b>
              <small>
                {lijst.filter((k) => k.akkoord).length} van {lijst.length} akkoord
              </small>
            </summary>
            {lijst.map((k) => (
              <KennisKaart key={k.id} k={k} proef={proef} />
            ))}
          </details>
        );
      })}
    </>
  );
}

const TALEN = [
  ["nl", "Nederlands"],
  ["en", "Engels"],
] as const;

function KennisKaart({ k, proef }: { k: Kennis; proef: Proef }) {
  const [bewerk, zetBewerk] = useState<{ nl: string; en: string } | null>(null);
  const nu = bewerk ?? k;
  const gelezen = TALEN.map(([taal, naam]) => ({ taal, naam, ...vulIn(nu[taal], taal) }));
  // Van een vraag aan kantoor is er maar één taal. Wat er wel staat, moet kloppen.
  const kan =
    gelezen.some((x) => x.tekst !== null) &&
    gelezen.every((x) => x.tekst !== null || !nu[x.taal].trim());
  return (
    <section className="kaart">
      <h2>{k.vragen.join(" · ") || "Als Sparky het niet weet"}</h2>
      <p className="stil">
        {k.akkoord ? "Akkoord. Sparky zegt dit nu zelf." : "Voorstel. Sparky zegt dit nog niet."}
      </p>
      {gelezen.map(({ taal, naam, tekst, fout }) =>
        bewerk ? (
          <label key={taal} className="hulp">
            <span>{naam}</span>
            <textarea
              className="los1"
              lang={taal}
              maxLength={800}
              value={bewerk[taal]}
              onChange={(e) => zetBewerk({ ...bewerk, [taal]: e.target.value })}
            />
            {fout && bewerk[taal].trim() ? <small role="alert">{fout}</small> : null}
          </label>
        ) : k[taal].trim() ? (
          <div key={taal} className="hulp">
            <span>{naam}</span>
            <p lang={taal}>{tekst ?? `Niet te tonen. ${fout}`}</p>
          </div>
        ) : null,
      )}
      {bewerk ? (
        <p className="stil">Laat codes zoals {"{hourly}"} staan. Daar komt de prijs vanzelf in.</p>
      ) : k.daarna || k.bron ? (
        <details className="intern">
          <summary>Alleen voor kantoor</summary>
          {k.daarna ? <p>Daarna: {k.daarna}</p> : null}
          {k.bron ? <p>Bron: {k.bron}</p> : null}
        </details>
      ) : null}
      <div className="kn">
        {bewerk ? (
          <button onClick={() => zetBewerk(null)}>Annuleren</button>
        ) : (
          <button onClick={() => zetBewerk({ nl: k.nl, en: k.en })}>Aanpassen</button>
        )}
        {k.akkoord && !bewerk ? (
          <button onClick={() => proef.kennis(k.id, { akkoord: false })}>Uitzetten</button>
        ) : (
          <button
            className="ja"
            disabled={!kan}
            onClick={() => {
              proef.kennis(k.id, { nl: nu.nl.trim(), en: nu.en.trim(), akkoord: true });
              zetBewerk(null);
            }}
          >
            Akkoord
          </button>
        )}
      </div>
    </section>
  );
}
