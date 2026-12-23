import { APPARATEN, KAMERS } from "../huis";
import {
  kamers,
  T,
  type Antwoorden,
  type Controle,
  type DienstDefinitie,
  type Kamer,
  type Plek,
} from "../contract";
import { isKantoortijd, prijs } from "../tarief";
import { keuze, o, vraagMeterkast, weetNiet } from "./delen";

const huis = (a: Antwoorden) =>
  a["waar"]?.soort === "huis" ? a["waar"] : { alles: false, plekken: [] as Plek[] };
const allesUit = (a: Antwoorden) => huis(a).alles;
/** Een heel vertrek of drie plekken: dan ligt het eerder aan de meterkast. */
const veelUit = (a: Antwoorden) =>
  huis(a).plekken.length >= 3 || huis(a).plekken.some((p) => p.alles);
const alleenMeterkast = (a: Antwoorden) =>
  huis(a).plekken.length > 0 && huis(a).plekken.every((p) => p.kamer === "meterkast");
const metMeterkast = (a: Antwoorden) => huis(a).plekken.some((p) => p.kamer === "meterkast");

const WERKT = T("Het werkt weer", "It works again");
const NIET = T("Nog steeds niet", "Still not working");

function controle(a: Antwoorden): Controle {
  const c = (
    vermoeden: Controle["vermoeden"],
    titel: Controle["titel"],
    uitleg: Controle["uitleg"],
    check: Controle["check"],
    materiaal: string[],
    antwoorden: Controle["antwoorden"] = [WERKT, NIET],
    eersteLostOp = true,
  ): Controle => ({ vermoeden, titel, uitleg, check, materiaal, antwoorden, eersteLostOp });
  const groot = veelUit(a);
  const mk = keuze(a, "meterkast");
  const app = groot ? undefined : huis(a).plekken.flatMap((p) => p.apparaten)[0];
  const ding = app ? APPARATEN[app] : null;
  const nl = ding?.naam.nl.toLowerCase(),
    en = ding?.naam.en.toLowerCase();
  const kabel = ding?.soort === "a" || ding?.soort === "v";

  if (allesUit(a) && keuze(a, "buren") === "ook")
    return c(
      "straat",
      T("Storing in de straat", "Outage in your street"),
      T("De netbeheerder lost dit op.", "The grid operator fixes this."),
      T("Kijk op de site van de netbeheerder.", "Check the grid operator's website."),
      ["Meetset"],
    );
  if (allesUit(a))
    return c(
      "groep_uit",
      T(
        "Waarschijnlijk staat de hoofd- of aardlekschakelaar uit",
        "The main or safety switch is probably off",
      ),
      T("Dan valt het hele huis uit.", "That cuts the whole house."),
      T(
        "Staat er een schakelaar omlaag? Zet hem één keer terug. Valt hij weer uit, laat hem dan uit.",
        "Is a switch down? Reset it once. If it trips again, leave it off.",
      ),
      ["Aardlekschakelaar", "Hoofdschakelaar", "Meetset"],
    );
  if (mk === "terug" || keuze(a, "merkt") === "slaat")
    return c(
      "lek",
      kabel
        ? T(`Waarschijnlijk lekt er stroom weg via de ${nl}`, `Probably a leak in the ${en}`)
        : T("Waarschijnlijk een lek of kortsluiting", "Probably a leak or short circuit"),
      T(
        "De beveiliging schakelt dan uit. Dat hoort zo.",
        "The safety switch then trips. That's its job.",
      ),
      T(
        "Trek de stekkers op die groep eruit en zet de groep één keer terug. Valt hij weer uit, laat hem dan uit.",
        "Unplug everything on that circuit and reset it once. If it trips again, leave it off.",
      ),
      ["Isolatiemeter", "Aardlekautomaat", "Inbouwstopcontact"],
    );
  if (mk === "omlaag" || (groot && mk !== "niets" && mk !== "stoppen"))
    return c(
      "groep_uit",
      T("Waarschijnlijk staat er één groep uit", "One circuit is probably off"),
      T(
        "Meerdere plekken hangen vaak aan dezelfde groep.",
        "Several spots often share one circuit.",
      ),
      T(
        "Trek daar de stekkers eruit en zet de schakelaar één keer terug. Valt hij weer uit, laat hem dan uit.",
        "Unplug everything there and reset the switch once. If it trips again, leave it off.",
      ),
      ["Installatieautomaat", "Aardlekschakelaar", "Meetset"],
    );
  if (mk === "stoppen")
    return c(
      "stop_doorgebrand",
      T("Misschien is er een stop kapot", "A fuse may have blown"),
      T("Draaistoppen gaan één keer mee.", "Screw-in fuses only work once."),
      T(
        "Kijk of er bij de stoppen een gekleurd plaatje los zit. Draai er niets uit.",
        "See if a coloured disc on a fuse has come loose. Don't unscrew anything.",
      ),
      ["Smeltveiligheden 16 A", "Offerte nieuwe groepenkast"],
      [T("Ja, los plaatje", "Yes, loose disc"), T("Ik zie niets", "I see nothing")],
      false,
    );
  if (ding?.soort === "s" || ding?.soort === "m")
    return c(
      ding.soort === "s" ? "losse_draad" : "losse_verbinding",
      ding.soort === "s"
        ? T("Misschien zit er een draad los", "A wire may be loose")
        : T("Misschien zit er een verbinding los", "A connection may be loose"),
      T("Dit kan warm worden. Gebruik het niet meer.", "This can heat up. Stop using it."),
      T(
        "Probeer hetzelfde apparaat in een andere kamer. Schroef niets open.",
        "Try the same appliance in another room. Don't open anything.",
      ),
      ["Inbouwstopcontact", "Lasklemmen", "Inbouwdoos"],
      [T("Daar doet hij het wel", "It works there"), T("Daar ook niet", "Not there either")],
      false,
    );
  if (ding?.soort === "l")
    return c(
      "lamp",
      T("Vaak is het de lamp of de dimmer", "Often it's the bulb or the dimmer"),
      T("Niet elke dimmer past bij led.", "Not every dimmer suits LED."),
      T(
        "Doe het licht uit, laat de lamp afkoelen en probeer een andere.",
        "Switch off, let the bulb cool and try another.",
      ),
      ["Led-dimmer", "Schakelaar", "Lasklemmen"],
    );
  if (ding?.soort === "b")
    return c(
      "vocht_buiten",
      T("Buiten is vocht vaak de oorzaak", "Outside, moisture is a common cause"),
      T(
        "Komt er regen in een doos of kabel, dan valt de boel uit.",
        "Rain in a box or cable cuts the power.",
      ),
      T(
        "Gebeurde het na regen? Blijf er dan af tot het is nagekeken.",
        "Did it happen after rain? Leave it alone until it has been checked.",
      ),
      ["Waterdicht stopcontact", "Lasdoos IP65", "Grondkabel"],
      [T("Ja, na regen", "Yes, after rain"), T("Nee, zomaar", "No, out of nowhere")],
      false,
    );
  if (ding?.soort === "c")
    return c(
      "cv",
      T("Het kan ook aan de ketel zelf liggen", "It may be the boiler itself"),
      T(
        "Dan heb je een cv-monteur nodig. Wij kijken de stroom ernaartoe na.",
        "Then you need a heating engineer. We check the power supply to it.",
      ),
      T(
        "Doet een lamp het op het stopcontact van de ketel?",
        "Does a lamp work on the boiler's outlet?",
      ),
      ["Inbouwstopcontact", "Meetset"],
      [T("Ja, die doet het", "Yes, it works"), T("Nee, ook niet", "No, neither")],
      false,
    );
  if (ding?.soort === "z")
    return c(
      "zonnepanelen",
      T("Misschien staat de groep van je panelen uit", "The circuit for your panels may be off"),
      T("Vaak zit die apart in de meterkast.", "It often has its own switch in the fuse box."),
      T(
        "Kijk of de omvormer een melding toont. Raak hem verder niet aan.",
        "See if the inverter shows a message. Don't touch it otherwise.",
      ),
      ["Aardlekautomaat", "Meetset"],
      [T("Ja, een melding", "Yes, a message"), T("Nee, niets", "No, nothing")],
      false,
    );
  if (ding)
    return c(
      "apparaat_of_voeding",
      T(
        `Het kan de ${nl} zijn, of de stroom ernaartoe`,
        `It may be the ${en}, or its power supply`,
      ),
      T("Eén test maakt al veel duidelijk.", "One test tells us a lot."),
      ding.soort === "v"
        ? T(
            "Kijk of in de meterkast een schakelaar omlaag staat. Raak verder niets aan.",
            "See if a switch in the fuse box is down. Don't touch anything else.",
          )
        : T(
            "Doet een ander apparaat het op hetzelfde stopcontact?",
            "Does another appliance work on the same outlet?",
          ),
      ["Inbouwstopcontact", "Installatieautomaat", "Meetset"],
      ding.soort === "v"
        ? [T("Ja, eentje", "Yes, one is"), T("Nee, alles staat aan", "No, all are on")]
        : [T("Ja, die wel", "Yes, that works"), T("Nee, ook niet", "No, neither")],
      false,
    );
  return c(
    "meten",
    T("Dit moet een monteur meten", "An electrician needs to measure this"),
    T("Op afstand kan ik dit niet zeker weten.", "I can't be sure from here."),
    T("Gebeurt het bij één apparaat of altijd?", "Does it happen with one appliance or always?"),
    ["Meetset", "Lasklemmen", "Installatieautomaat"],
    [T("Bij één apparaat", "One appliance"), T("Altijd", "Always")],
    false,
  );
}

export const storing: DienstDefinitie = {
  dienst: "storing",
  versie: 1,
  naam: T("Er doet iets het niet", "Something isn't working"),
  vragen: [
    {
      code: "waar",
      soort: "huis",
      titel: T("In welk deel van je huis?", "Which part of your home?"),
      huis: {
        kamers: [...kamers],
        apparaten: true,
        stand: "kapot",
        alles: T("In het hele huis", "The whole house"),
      },
    },
    {
      code: "buren",
      soort: "keuze",
      titel: T("Hebben je buren wel stroom?", "Do your neighbours have power?"),
      opties: [
        o("wel", "Ja, zij wel", "Yes, they do"),
        o("ook", "Nee, zij ook niet", "No, theirs is out too"),
        weetNiet,
      ],
      tonenAls: allesUit,
    },
    {
      code: "merkt",
      soort: "keuze",
      titel: T("Wat merk je precies?", "What exactly do you notice?"),
      opties: [
        o("niks", "Doet helemaal niks", "Does nothing at all"),
        o("slaat", "Laat de stroom uitvallen", "Trips the power"),
        o("knippert", "Knippert of valt af en toe weg", "Flickers or cuts out"),
        o("heet", "Wordt warm, ruikt of zoemt", "Gets warm, smells or buzzes", { gevaar: "hitte" }),
        weetNiet,
      ],
      tonenAls: (a) => !allesUit(a) && !veelUit(a) && !alleenMeterkast(a),
    },
    {
      code: "meterkast",
      soort: "keuze",
      titel: T("Kijk even in de meterkast", "Take a look at the fuse box"),
      uitleg: T(
        "Alleen kijken, luisteren en ruiken. Niets aanraken.",
        "Only look, listen and smell. Don't touch.",
      ),
      opties: [
        o("omlaag", "Er staat een schakelaar omlaag", "A switch is down"),
        o("terug", "Een schakelaar klapt steeds terug", "A switch keeps tripping"),
        o("stoppen", "Ik heb nog draaistoppen", "I have screw-in fuses"),
        o("niets", "Alles ziet er normaal uit", "Everything looks normal"),
        o("gek", "Ik ruik, hoor of voel iets vreemds", "I smell, hear or feel something odd", {
          gevaar: "overig",
        }),
        weetNiet,
      ],
      tonenAls: (a) => !allesUit(a) && metMeterkast(a),
    },
    {
      ...vraagMeterkast,
      titel: T(
        "We kijken eerst of we je op afstand kunnen helpen.",
        "Let's first see if we can help you remotely.",
      ),
      uitleg: T(
        "Stuur een foto van je meterkast, met de deur open. Een elektricien kijkt met je mee.",
        "Send a photo of your fuse box with the door open. An electrician will look with you.",
      ),
      tonenAls: (a) => keuze(a, "buren") !== "ook",
    },
  ],
  controle,
  uitkomst: (_a, nu) => ({
    route: "monteur",
    titel: T(
      "Dan kijken we er graag bij jou thuis naar.",
      "Then we'd like to take a look at your home.",
    ),
    prijs: prijs("eerste_uur", isKantoortijd(nu) ? "emergencyFirstHour" : "offHoursFirstHour"),
    schouwprijs: null,
    letOp: [T("Wordt het meer, dan hoor je dat eerst.", "If it becomes more, you hear it first.")],
  }),
};

export const heelHuisUit = (): Antwoorden => ({
  waar: { soort: "huis", alles: true, plekken: [] },
});
export const kamerNaam = (k: Kamer) => KAMERS[k].naam;
