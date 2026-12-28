import type { Plan } from "../index.js";
export interface KastOpties {
  plan?: Plan;
  rol?: "klant" | "monteur";
  vanaf?: Partial<Record<1 | 3, number>>;
  nonce?: string;
  /** Alleen de teksten op het scherm. Het plan zelf blijft Nederlands, voor kantoor. */
  taal?: "nl" | "en";
  /** Na elke wijziging, zodat de host het concept kan bewaren. */
  onWijzig?: (plan: Plan) => void;
  onBevestig: (plan: Plan) => void;
  onTerug?: (plan: Plan) => void;
}
export function openKast(options: KastOpties): { sluit: () => void; concept: () => Plan };
