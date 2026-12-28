import type { Periode, StappenOverzicht } from "./contract";
import { STAP_VOLGORDE } from "./stappen";

const amsterdamseDag = (d: Date) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Amsterdam" }).format(d);

export function periode(dagen: Periode, nu = new Date()) {
  const tot = amsterdamseDag(nu);
  // Rekenen op kalenderdatums, ook als de lokale dag 23 of 25 uur duurt.
  const eerste = new Date(tot);
  eerste.setUTCDate(eerste.getUTCDate() - dagen + 1);
  return { vanaf: eerste.toISOString().slice(0, 10), tot };
}

export async function overzicht(dagen: Periode): Promise<StappenOverzicht> {
  const { vanaf, tot } = periode(dagen);
  const leeg = { vanaf, tot, actief: false, eersteMeting: null, formulieren: [] };
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.rpc("stappen_overzicht", {
    _vanaf: vanaf,
    _tot: tot,
  });
  // Alleen een nog niet uitgevoerde migratie is "uit"; een storing hoort zichtbaar te zijn.
  if (error && ["42P01", "42883", "PGRST202"].includes(error.code)) return leeg;
  if (error || !data) throw new Error("Stappenoverzicht niet beschikbaar.");
  const { eersteMeting, formulieren } = data as Pick<
    StappenOverzicht,
    "eersteMeting" | "formulieren"
  >;
  // Vóór de eerste meting is er niet gemeten; dat is iets anders dan nul bezoekers.
  const begin = eersteMeting ? amsterdamseDag(new Date(eersteMeting)) : vanaf;
  for (const f of formulieren) {
    // De database geeft alleen dagen met bezoekers terug.
    const dagen = new Map(f.perDag.map((d) => [d.dag, d]));
    f.perDag = [];
    for (
      const d = new Date(begin > vanaf ? begin : vanaf);
      d <= new Date(tot);
      d.setUTCDate(d.getUTCDate() + 1)
    ) {
      const dag = d.toISOString().slice(0, 10);
      f.perDag.push(dagen.get(dag) ?? { dag, gestart: 0, verzonden: 0 });
    }
    const stappen = new Map(f.stappen.map((s) => [s.code, s]));
    f.stappen = STAP_VOLGORDE[f.formulier].map(
      (code) =>
        stappen.get(code) ?? {
          code,
          bereikt: 0,
          voltooid: 0,
          gestopt: 0,
          mediaanSeconden: null,
        },
    );
  }
  return {
    vanaf,
    tot,
    actief: process.env.STAPPENMETING_ENABLED === "true",
    eersteMeting,
    formulieren,
  };
}
