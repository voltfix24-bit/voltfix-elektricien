import { useEffect, useState } from "react";
import { bezoekHerkomst } from "../ad-visit-tracker";
import { isLikelyBot } from "../analytics";
import { readConsent } from "../consent";
import { detectDevice } from "../conversion-context";
import { isFormTestSession } from "../form-test-link";
import type { Meting } from "../sparky/meting";
import type { Formulier, Soort } from "./contract";
import { MAX_EVENTS, STAP_VOLGORDE } from "./stappen";

const url = "/api/public/track/stap";
type Taal = "nl" | "en";
export function maakMeting(formulier: Formulier, taal: Taal | (() => Taal)) {
  let poging = "",
    stap = "",
    volgnummer = 0,
    begin = 0;
  function meld(soort: Soort) {
    try {
      if (!stap || volgnummer >= MAX_EVENTS || isFormTestSession() || isLikelyBot()) return;
      if (!poging) {
        poging = crypto.randomUUID();
        begin = performance.now();
        volgnummer = 0;
      }
      const toestemming = readConsent()?.analytics_storage === "granted";
      const apparaat = toestemming ? detectDevice() : null;
      const body = JSON.stringify({
        id: crypto.randomUUID(),
        poging,
        volgnummer: ++volgnummer,
        formulier,
        taal: typeof taal === "function" ? taal() : taal,
        versie: "huidig-1",
        pad: location.pathname,
        soort,
        stap,
        seconden: (performance.now() - begin) / 1000,
        toestemming,
        herkomst: toestemming ? bezoekHerkomst() : null,
        apparaat: apparaat === "unknown" ? null : apparaat,
      });
      try {
        if (navigator.sendBeacon?.(url, body)) return;
      } catch {
        /* probeer fetch */
      }
      void fetch(url, { method: "POST", body, keepalive: true }).catch(() => {});
    } catch {
      /* Meten mag de aanvraag nooit onderbreken. */
    }
  }
  function getoond(code: string) {
    if (stap === code || !STAP_VOLGORDE[formulier].includes(code)) return;
    stap = code;
    meld("getoond");
  }
  return {
    start: getoond,
    getoond,
    voltooid: () => meld("voltooid"),
    fout: () => meld("fout"),
    doorverwezen: () => meld("doorverwezen"),
    contactKlik({ target }: { target: EventTarget }) {
      if (
        target instanceof Element &&
        target.closest(
          'a[href^="tel:"],a[href^="https://wa.me/"],a[href^="https://api.whatsapp.com/"]',
        )
      )
        meld("doorverwezen");
    },
    gesloten() {
      meld("gesloten");
      stap = "";
    },
    verzonden() {
      meld("verzonden");
      poging = stap = "";
      volgnummer = 0;
    },
  };
}

export function useStappenmeting(
  formulier: "groepenkast" | "perilex",
  taal: "nl" | "en",
  open: boolean,
  step: number,
) {
  const [meting] = useState(() => maakMeting(formulier, taal));
  useEffect(() => {
    if (open) meting.getoond(STAP_VOLGORDE[formulier][step - 1]);
    else meting.gesloten();
  }, [formulier, open, step, meting]);
  return meting;
}

// Sparky meldt elke stap één keer per gesprek, ook als de klant teruggaat. Een nieuwe stap
// betekent dus dat de vorige is beantwoord. Elk gesprek is een eigen poging.
export function maakSparkyMeting(taal: () => Taal) {
  let m: ReturnType<typeof maakMeting> | null = null;
  const toon = (stap: string) => {
    if (m) m.voltooid();
    else {
      m = maakMeting("sparky", taal);
      m.start("begin");
      if (stap === "begin") return;
      m.voltooid();
    }
    m.getoond(stap);
  };
  return {
    opnieuw() {
      m = null;
      toon("begin");
    },
    meld({ soort, stap }: Pick<Meting, "soort" | "stap">) {
      if (soort === "geopend") {
        if (!m && stap === "nieuw") toon("begin");
      } else if (soort === "stap") toon(stap);
      else if (soort === "verzonden") {
        toon("klaar");
        m?.verzonden();
        m = null;
      } else if (soort !== "gestart") m?.[soort]();
    },
  };
}
