import { describe, expect, it } from "vitest";
import { antwoordOp } from "./antwoord";
import { KENNISBANK, precies, vulIn } from "./kennisbank";

const tekstVan = (id: string, taal: "nl" | "en") =>
  vulIn(KENNISBANK.find((k) => k.id === id)![taal], taal).tekst;
const zegt = (q: string, taal: "nl" | "en" = "nl") => {
  const r = antwoordOp(KENNISBANK, q, taal);
  return r?.soort === "antwoord" ? r.tekst : null;
};

describe("gewone klantvragen krijgen het juiste antwoord", () => {
  it.each([
    ["wat kost een groepenkast", "gk-prijs"],
    ["wat kost een extra groep", "gk-uitbreiden"],
    ["hoeveel kost een extra groep in een nieuwe kast", "gk-prijs"],
    ["hoeveel kost hager", "gk-merk"],
    ["plaatsen jullie ook schneider", "gk-merk"],
    ["kan ik een eaton kast krijgen", "gk-merk"],
    ["welk merk groepenkast", "gk-merk"],
    ["heb ik 10 jaar garantie", "garantie"],
    ["hoe lang garantie op abb", "garantie"],
    ["komen jullie in almere", "werkgebied"],
    ["werken jullie in amstelveen", "werkgebied"],
    ["wat kost voorrijden", "prijs-voorrijden"],
    ["kan ik pinnen", "betalen"],
    ["mijn stroom is uitgevallen", "storing-geen-stroom"],
    ["aardlek springt eruit", "storing-aardlek"],
    ["wat kost een kookplaat aansluiten", "perilex-prijs"],
    ["wat kost een laadpaal", "laadpaal-prijs"],
    ["wat kost een elektricien", "prijs-uur"],
    ["ben je een robot", "wie-is-sparky"],
  ])("%s", (q, id) => expect(zegt(q)).toBe(tekstVan(id, "nl")));

  it.each([
    ["what does a new fuse box cost", "gk-prijs"],
    ["is a fuse box from hager possible", "gk-merk"],
    ["which brands do you use", "gk-merk"],
    ["can i pay by card", "betalen"],
    ["do you work in haarlem", "werkgebied"],
  ])("%s", (q, id) => expect(zegt(q, "en")).toBe(tekstVan(id, "en")));

  it.each([
    "wat kost zonnepanelen aansluiten",
    "Wat kost het aansluiten van zonnepanelen?",
    "How much do you charge for fitting a ceiling fan?",
    "Can you install an AEG oven?",
    "How much does it cost to replace a fuse?",
    "Wat kost een groep vervangen in de meterkast?",
    "What does a new circuit in my fuse box cost?",
    "Wat kost een Hager rookmelder?",
    "Wat kost een monteur per dag?",
    "Wat kost een stopcontact in de meterkast?",
    "Wat kost een laadpaal verplaatsen?",
    "Komen jullie in het weekend?",
    "What does a phone charger cost?",
    "Wat kost een groepenkast verplaatsen?",
    "Kan mijn meterkast geschilderd worden?",
    "Can you install a Siemens extractor hood?",
    "Plaatsen jullie een ABB rookmelder?",
    "Wat rekenen jullie voor zonnepanelen aansluiten om 18 uur?",
    "Wat kost een monteur voor een lamp?",
    "Does building code require you to install Hager?",
    "Kunnen jullie een Siemens kookplaat plaatsen?",
    "Is it a legal requirement to install Hager?",
    "Is Hager wettelijk verplicht?",
    "ik wil mijn afspraak verzetten",
    "ik wil een klacht indienen",
    "waar blijft de monteur",
    "is het verplicht om aardlek te hebben",
    "mag ik betalen in termijnen",
    "wat is het weer vandaag",
  ])("weet Sparky niet, dus een collega helpt: %s", (q) => expect(zegt(q)).toBeNull());

  it.each([
    "wat is het tarief per uur",
    "wat kost het als er een monteur langskomt",
    "Wat rekenen jullie per uur?",
  ])("toont de uurtarieven: %s", (q) =>
    expect(antwoordOp(KENNISBANK, q, "nl")).toMatchObject({ blok: { soort: "tijden" } }),
  );

  it("elke voorbeeldvraag hoort bij precies één antwoord", () => {
    for (const k of KENNISBANK)
      if (!k.id.startsWith("gevaar-"))
        for (const v of k.vragen) expect([v, precies(KENNISBANK, v)?.id]).toEqual([v, k.id]);
  });
});
