import { arrivalByPhoneSentenceEn, arrivalByPhoneSentenceNl, business } from "@/lib/business";
import { T } from "./contract";

/** Wat Sparky belooft. De bewoording komt uit business.ts, net als op de rest van de site. */
export const SPOED = T(`${arrivalByPhoneSentenceNl}.`, `${arrivalByPhoneSentenceEn}.`);
export const REACTIE = T(
  `Je krijgt binnen ${business.replyMinutes} minuten een reactie.`,
  `We reply within ${business.replyMinutes} minutes.`,
);
