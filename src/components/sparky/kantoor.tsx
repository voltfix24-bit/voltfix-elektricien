import { useState } from "react";
import { DIENSTEN } from "@/lib/sparky/diensten";
import type { Proef, ProefKennis, ProefStand, ProefVraag } from "@/lib/sparky/proefdienst";
import { ROUTE, werkbonRegels } from "@/lib/sparky/werkbon";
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
            <Bon regels={werkbonRegels(aanvraag.werkbon, aanvraag.contact, aanvraag.fotos)} />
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
            stand.kennis.map((k) => <KennisKaart key={k.id} k={k} proef={proef} />)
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

function KennisKaart({ k, proef }: { k: ProefKennis; proef: Proef }) {
  const [tekst, zetTekst] = useState(k.antwoord);
  return (
    <section className="kaart">
      <h2>{k.vraag}</h2>
      <p className="stil">
        {k.akkoord
          ? "Sparky zegt dit nu zelf."
          : "Wacht op jouw akkoord. Sparky zegt dit nog niet."}
      </p>
      <textarea
        className="los1"
        aria-label="Antwoord"
        maxLength={800}
        value={tekst}
        onChange={(e) => zetTekst(e.target.value)}
      />
      <div className="kn">
        <button onClick={() => proef.kennis(k.id, null)}>Weggooien</button>
        {k.akkoord && tekst === k.antwoord ? (
          <button onClick={() => proef.kennis(k.id, { akkoord: false })}>Uitzetten</button>
        ) : (
          <button
            className="ja"
            disabled={!tekst.trim()}
            onClick={() => proef.kennis(k.id, { akkoord: true, antwoord: tekst.trim() })}
          >
            Akkoord
          </button>
        )}
      </div>
    </section>
  );
}
