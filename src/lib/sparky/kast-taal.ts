import type { Taal } from "./contract";

/** Engelse teksten bij de groepenkastvragen. De module zelf spreekt alleen Nederlands. */
const EN: Record<string, string> = {
  "Hoe wil je beginnen?": "How would you like to start?",
  "Snel, met een foto": "Quick, with a photo",
  "Help mij kiezen": "Help me choose",
  "Ik weet wat ik wil": "I know what I want",
  "Welke apparaten gebruik je al en wil je blijven gebruiken?":
    "Which appliances do you already have and want to keep?",
  "Wat wil je nu extra aansluiten?": "What do you want to connect now?",
  "Wat wil je in de toekomst nog kunnen aansluiten?": "What might you connect in the future?",
  "Stel je kast samen. Je kunt de onderdelen ook verslepen.":
    "Put your fuse box together. You can also drag the parts.",
  "Hoeveel groepen heb je nodig?": "How many circuits do you need?",
  "Weet ik niet, help mij hierbij": "I don't know, help me with this",
  "Wat wil je ons verder nog vertellen?": "Anything else you'd like to tell us?",
  "Snelle aanvraag: alleen gevraagd wat er nu bij moet.":
    "Quick request: we only asked what to connect now.",
  "Weet ik niet": "I don't know",
  Geen: "None",
  Groepen: "Circuits",
  Behouden: "Keeping",
  "Nu erbij": "Adding now",
  Later: "Later",
  Opmerking: "Note",
  Indeling: "Layout",
  "1 fase": "1 phase",
  "2 fasen": "2 phases",
  "3 fasen": "3 phases",
  Inductiekookplaat: "Induction hob",
  Laadpaal: "EV charger",
  Warmtepomp: "Heat pump",
  Zonnepanelen: "Solar panels",
  Thuisbatterij: "Home battery",
  Airco: "Air conditioning",
  Oven: "Oven",
  Wasmachine: "Washing machine",
  Vaatwasser: "Dishwasher",
  Wasdroger: "Dryer",
  Kokendwaterkraan: "Boiling-water tap",
  Boiler: "Water heater",
  Sauna: "Sauna",
  "Schuur of garage": "Shed or garage",
  Vloerverwarming: "Underfloor heating",
  Deurbel: "Doorbell",
  "Ander apparaat": "Other appliance",
};
export function kastTekst(nl: string, taal: Taal): string {
  if (taal === "nl") return nl;
  const fase = /^(.+?)( \d+)?: hoeveel fasen\?$/.exec(nl);
  if (fase) return `${EN[fase[1]] ?? fase[1]}${fase[2] ?? ""}: how many phases does it use?`;
  return EN[nl] ?? nl;
}
