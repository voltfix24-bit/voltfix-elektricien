import { amsterdamNow } from "@/lib/schedule";
import { prices } from "@/lib/pricing";
import type { Prijs, Taal } from "./contract";

const sleutel = (d: Date) => `${d.getMonth() + 1}-${d.getDate()}`;

function eerstePaasdag(jaar: number): Date {
  const a = jaar % 19,
    b = Math.floor(jaar / 100),
    c = jaar % 100;
  const h =
    (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return new Date(jaar, Math.floor(n / 31) - 1, (n % 31) + 1);
}

export function isFeestdag(dag: Date): boolean {
  const jaar = dag.getFullYear();
  const paas = eerstePaasdag(jaar);
  const na = (n: number) => sleutel(new Date(jaar, paas.getMonth(), paas.getDate() + n));
  const koningsdag = new Date(jaar, 3, 27).getDay() === 0 ? "4-26" : "4-27";
  return ["1-1", na(1), koningsdag, na(39), na(50), "12-25", "12-26"].includes(sleutel(dag));
}

/** Werkdag 08:00 tot 18:00 op de klok van Amsterdam. */
export const isKantoortijd = (nu: Date): boolean => isKantoorklok(amsterdamNow(nu));
/** Hetzelfde, voor een datum die al op de klok van Amsterdam staat. */
export function isKantoorklok(d: Date): boolean {
  return d.getDay() % 6 !== 0 && d.getHours() >= 8 && d.getHours() < 18 && !isFeestdag(d);
}

/** Eén regel uit pricing.ts als prijs. */
export function prijs(vorm: Prijs["vorm"], ...sleutels: (keyof typeof prices)[]): Prijs {
  const regels = sleutels.map((s) => ({ sleutel: s, aantal: 1, centen: prices[s] * 100 }));
  return { vorm, regels, totaalCenten: regels.reduce((som, r) => som + r.centen, 0) };
}

export function bedrag(centen: number, taal: Taal): string {
  const heel = centen % 100 === 0;
  const getal = (centen / 100).toLocaleString(taal === "nl" ? "nl-NL" : "en-GB", {
    minimumFractionDigits: heel ? 0 : 2,
    maximumFractionDigits: heel ? 0 : 2,
  });
  return taal === "nl" ? `€\u00a0${getal}` : `€${getal}`;
}
