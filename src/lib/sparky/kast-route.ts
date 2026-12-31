import type { Taal } from "./contract";
import { calculate, leesInvoer, snelleNotitie, type Concept, type Invoer, type Plan } from "./kast";
import { kastTekst } from "./kast-taal";
import { leesMerk, merkVan, type Merk } from "./merk";
export const telefoonProef =
  import.meta.env.MODE === "sparky-telefoon" && import.meta.env.VITE_SPARKY_KAST === "1";
/** De losse preview als één bestand: zonder server, alles blijft op de pagina. */
export const losseProef = import.meta.env.MODE === "sparky-los";
/** De groepenkast samenstellen. Zonder de schakelaar van de server staat Sparky zelf nergens. */
export const kastAan: boolean = true;
export function ontwerpZin(plan: Plan, taal: Taal = "nl") {
  const p = calculate(plan);
  if (p.error) throw Error("Controleer de indeling");
  const { group, cook, power, bell, rcbo, rcd, spare } = p.all;
  if (taal === "en") {
    const n = (aantal: number, naam: string) =>
      aantal && `${aantal} ${naam}${aantal === 1 ? "" : "s"}`;
    return [
      plan.phase === 1 ? "1 phase" : "3 phases",
      n(group, "standard circuit"),
      cook && `${n(cook, "cooker circuit")} (${cook * 2} circuits)`,
      n(power, "three-phase circuit"),
      n(bell, "bell transformer"),
      n(rcbo, "RCBO"),
      n(rcd, "RCD"),
      spare && `${spare} reserved`,
      p.ext && `extension on the ${plan.side === "left" ? "left" : "right"}`,
      `${p.used} of ${p.total} slots`,
    ]
      .filter(Boolean)
      .join(" · ");
  }
  return [
    plan.phase === 1 ? "1 fase" : "3 fasen",
    group + " gewone groepen",
    cook &&
      cook + (cook === 1 ? " fornuisgroep" : " fornuisgroepen") + " (" + cook * 2 + " groepen)",
    power && power + " krachtgroep",
    bell && bell + " beltrafo",
    rcbo && rcbo + " aardlekautomaat",
    rcd + " aardlekschakelaars",
    spare && spare + " reserve",
    p.ext && "uitbreiding " + (plan.side === "left" ? "links" : "rechts"),
    p.used + " van " + p.total + " plekken",
  ]
    .filter(Boolean)
    .join(" · ");
}
/** Meer groepen in het eigen ontwerp dan er in de startprijs zitten: 8 bij 1 fase, 9 bij 3 fasen. */
export function meerGroepen(kast: Concept | undefined): boolean {
  const plan = kast?.route === "zelf" ? kast.plan : undefined;
  if (!plan) return false;
  const p = calculate(plan);
  // Past het niet meer in de kast, dan zijn het er zeker meer.
  return p.error ? p.error === "capacity" : p.groupCount > (plan.phase === 1 ? 8 : 9);
}
/**
 * De aanvraag voor kantoor. Wat de klant zelf typte gaat mee, ook bij de snelle route. Een ander
 * merk staat in de opmerking, zodat kantoor en Booking het zonder nieuw veld lezen.
 */
export function kastInvoer(kast: Concept, eigenWoorden: string, merk?: Merk): Invoer {
  const kaal = leesInvoer(kast);
  const regel = merkVan(merk).meer ? `Merk: ${leesMerk(merk, "nl")}.` : "";
  const i = regel
    ? {
        ...kaal,
        opmerking: [kaal.opmerking.slice(0, 2900), regel].filter(Boolean).join(" "),
      }
    : kaal;
  const woorden = eigenWoorden.trim();
  if (!woorden || i.opmerking.includes(woorden)) return i;
  return {
    ...i,
    opmerking: [i.opmerking, `"${woorden}"`].filter(Boolean).join(" ").slice(0, 3000),
  };
}
/**
 * De aanvraag in leesbare regels. Kantoor ziet alles. De klant ziet alleen wat is gevraagd en
 * beantwoord, dus geen rij "Weet ik niet" en geen notitie voor kantoor.
 */
export function kastRegels(i: Invoer, taal: Taal = "nl", klant = false): [string, string][] {
  const t = (x: string) => kastTekst(x, taal);
  const regels: [string, string][] =
    i.route === "zelf"
      ? [["Indeling", ontwerpZin(i.plan, taal)]]
      : [["Groepen", String(i.groepen ?? "Weet ik niet")]];
  if (klant && i.route !== "zelf" && i.groepen === null) regels.length = 0;
  for (const k of ["existing", "now", "later"] as const) {
    const lijst = i.route === "zelf" ? i.plan.devices.filter((d) => d.when === k) : i[k];
    if (klant && (lijst === null || (i.route === "zelf" && !lijst.length))) continue;
    regels.push([
      { existing: "Behouden", now: "Nu erbij", later: "Later" }[k],
      lijst === null
        ? "Weet ik niet"
        : lijst
            .map((d) =>
              [
                t(d.name),
                d.model,
                klant && d.phases === "Weet ik niet" ? "" : t(d.phases ?? ""),
                d.detail,
                d.charge,
              ]
                .filter(Boolean)
                .join(" · "),
            )
            .join(", ") || "Geen",
    ]);
  }
  const snel = i.opmerking.startsWith(snelleNotitie);
  if (klant && snel) {
    const eigen = i.opmerking.slice(snelleNotitie.length).trim();
    if (eigen) regels.push(["Opmerking", eigen]);
  } else if (i.opmerking)
    regels.push([
      "Opmerking",
      snel ? t(snelleNotitie) + i.opmerking.slice(snelleNotitie.length) : i.opmerking,
    ]);
  return regels.map(([k, v]) => [t(k), t(v)]);
}
