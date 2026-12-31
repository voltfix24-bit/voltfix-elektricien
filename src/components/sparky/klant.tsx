import { createContext, useContext, type ComponentType, type CSSProperties } from "react";
import { aggregateRating } from "@/data/reviews";
import { business, telHref, whatsappHref } from "@/lib/business";
import { counterpartPath, toEnPath } from "@/lib/i18n";
import { T, type Taal, type Tekst } from "@/lib/sparky/contract";
import { Lamp } from "./lamp";
import { Logo } from "./logo";

/**
 * Alles wat per bedrijf anders is: naam, logo, kleuren, toon, contact en vaste teksten.
 * De toon zit in de teksten zelf. Diensten, prijzen en antwoorden komen later.
 */
export type Klant = {
  bedrijf: string;
  /** Hoe de chatbot heet. Mag gewoon "de chatbot" zijn. */
  bot: string;
  Logo: ComponentType;
  /** Het beeld bij de chat. Standaard het bedrijf zelf, nooit een mensengezicht. */
  beeld: "logo" | "lamp";
  /** Kleuren uit sparky.css die anders zijn, zoals { "--lila": "#dfeee6" }. */
  kleuren?: Record<`--${string}`, string>;
  telefoon: { toon: string; link: string };
  mail: string;
  whatsapp: (bericht: string, plek: string, taal: Taal) => string;
  /** Een pagina op de site, of niets als die in deze taal niet bestaat. */
  pagina: (pad: string, taal: Taal) => string | null;
  privacy: Tekst;
  /** Op een breed scherm als paneel naast de pagina, zodat die bruikbaar blijft. */
  paneel: boolean;
  teksten: {
    /** De knop op de pagina. Zegt altijd dat het een chatbot is. */
    ingang: Tekst;
    boven: Tekst;
    kop: Tekst;
    onder: Tekst;
    /** De eerste regel in de chat: dit is een chatbot, en dit kan hij. */
    start: Tekst;
    vraag: Tekst;
    label: Tekst;
    appBericht: Tekst;
  };
};

const site = (pad: string) => `${business.url}${pad}`;

export const VOLTFIX: Klant = {
  bedrijf: "VoltFix",
  bot: "Sparky",
  Logo,
  beeld: "lamp",
  telefoon: { toon: business.phoneDisplay, link: telHref },
  mail: business.email,
  whatsapp: (bericht, plek, taal) =>
    whatsappHref(bericht, { campaign: "sparky", content: plek, term: taal }),
  pagina: (pad, taal) =>
    counterpartPath(pad) === null ? null : site(taal === "nl" ? pad : toEnPath(pad)),
  privacy: T(site("/privacybeleid"), site(toEnPath("/privacybeleid"))),
  paneel: true,
  teksten: {
    ingang: T("Vraag het de chatbot", "Ask the chatbot"),
    boven: T("Elektricien Amsterdam", "Electrician in Amsterdam"),
    kop: T("Wat is er aan de hand met je stroom?", "What's going on with your power?"),
    onder: T(
      `${aggregateRating.ratingValue.toFixed(1).replace(".", ",")} op Google, ${aggregateRating.reviewCount} reviews. Sparky is de chatbot van VoltFix.`,
      `${aggregateRating.ratingValue.toFixed(1)} on Google, ${aggregateRating.reviewCount} reviews. Sparky is the VoltFix chatbot.`,
    ),
    start: T(
      "Je chat met Sparky, de chatbot van VoltFix. Ik kan prijzen laten zien en een aanvraag voorbereiden.",
      "You're chatting with Sparky, the VoltFix chatbot. I can show prices and prepare a request.",
    ),
    vraag: T("Wat is er aan de hand?", "What's going on?"),
    label: T("Chatbot van VoltFix", "VoltFix chatbot"),
    appBericht: T("Hoi VoltFix, ik heb een vraag.", "Hi VoltFix, I have a question."),
  },
};

const Welke = createContext<Klant>(VOLTFIX);
export const KlantProvider = Welke.Provider;
export const useKlant = () => useContext(Welke);

/** Het beeld bij de chat: de lamp van Sparky, of anders de eerste letter van het bedrijf. */
export function Beeld({ sterkte, aan }: { sterkte: number; aan?: boolean }) {
  const klant = useKlant();
  if (klant.beeld === "lamp") return <Lamp sterkte={sterkte} aan={aan} />;
  return (
    <div className="lamp merk" style={{ "--l": 0 } as CSSProperties} aria-hidden="true">
      {klant.bedrijf.slice(0, 1)}
    </div>
  );
}
