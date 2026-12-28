import { z } from "zod";
import { houseNumberPattern as number, isAddressAnswer } from "./contact-address";
import { isUrgentLead } from "./lead-urgency";
import { amsterdamToday } from "./booking/planning";
import { isEmergencyLead } from "./lead-overdue";
import type { PerilexPriceSnapshot } from "./booking/perilex-routing";
import { storedPerilexGross } from "./booking/perilex-snapshot";

export const headings = {
  contact: "Aanvraag via het contactformulier",
  schedule: "Aanvraag via de afsprakenkiezer",
  perilex: "Aanvraag via het Perilexformulier",
} as const;

const jobs = new Map([
  ["Spoed / storing", "storing"],
  ["Emergency / fault", "storing"],
  ["Stroomstoring of kortsluiting", "storing"],
  ["Power outage or short circuit", "storing"],
  ["Groepenkast vervangen", "groepenkast"],
  ["Fuse box replacement", "groepenkast"],
  ["Perilex / kookgroep", "perilex"],
  ["Perilex / cooker circuit", "perilex"],
  ["Stopcontacten / verlichting", "stopcontact_verlichting"],
  ["Sockets / lighting", "stopcontact_verlichting"],
  ["Laadpaal", "laadpaal"],
  ["EV charger", "laadpaal"],
  ["Anders", "overig"],
  ["Other", "overig"],
]);

export const perilexFormRoutes = {
  fixed_existing_priority: [
    "vaste_prijs",
    "Perilex aansluiten met voorrang, onder voorbehoud van beschikbaarheid",
  ],
  site_survey: ["schouw", "Schouw op locatie"],
  photo_review: ["fotobeoordeling", "Fotobeoordeling"],
  fault_review: ["offerte_op_afstand", "Beoordeling van een storing"],
  safety_call: ["monteur", "Veiligheidsadvies en bellen"],
} as const;

const dangerWords =
  /power (outage|cut)|power(\s?('s|’s)| is| was| went| has gone) (\w+ ){0,2}(out|off|down)\b|(no|lost|without) (power|electricity)|short circuit|burning|smoke(?![ -]?(detector|alarm|sensor))|sparks|electric shock|geen (stroom|elektra)|zonder stroom|stroom(uitval|loos)|stroom.{0,25}(uitgevallen|valt|viel|weg(ge\w+|val\w*|viel)?)\b|(stroom|elektra) (is|was) (\w+ ){0,2}uit\b|(stroom|elektra) uit\b(?! (de|het|een)\b)|kortsluiting|brandlucht|verbrand|\brook\b|vonk|\bschok/i;

/**
 * Huisnummer uit "straat + nummer". Een reeks zoals 12-14 blijft staan zoals getypt; PDOK
 * controleert het eerste nummer. Begint een straat met een rangnummer (1e, 2de), dan telt dat niet mee.
 */
export function scheduleNumber(line: unknown) {
  if (typeof line !== "string" || line.length > 160) return null;
  const match = /^(?:\d{1,2}(?:e|de|ste)\s)?[^\d]*\p{L}[^\d]*(\d.*)$/iu.exec(line.trim());
  if (!match || /\d\s+(en|and)\s+\d/i.test(match[1])) return null;
  return number.test(match[1]) ? match[1] : null;
}

const address = z.object({
  street: z.string().trim().min(1).max(120),
  city: z.string().trim().min(1).max(80),
  houseNumber: z
    .string()
    .trim()
    .min(1)
    .max(18)
    .regex(/^[1-9]\d*/),
  postalCode: z
    .string()
    .trim()
    .regex(/^[1-9]\d{3}\s?[a-z]{2}$/i),
});

export async function resolveAddress(postalCode: string, houseNumber: string) {
  try {
    const query = encodeURIComponent(
      `postcode:${postalCode} and huisnummer:${parseInt(houseNumber, 10)}`,
    );
    const response = await fetch(
      "https://api.pdok.nl/bzk/locatieserver/search/v3_1/free?fq=type:adres&rows=1&q=" + query,
      { signal: AbortSignal.timeout(2500), redirect: "error" },
    );
    if (!response.ok) return null;
    const doc = (await response.json()).response?.docs?.[0];
    if (!isAddressAnswer(doc, postalCode, houseNumber)) return null;
    return (
      address.safeParse({
        postalCode,
        houseNumber,
        street: doc.straatnaam,
        city: doc.woonplaatsnaam,
      }).data ?? null
    );
  } catch {
    return null;
  }
}

const perilexFields = address.extend({
  customerNote: z.string().optional(),
  callbackRequested: z.boolean().optional(),
  planning: z
    .object({
      kind: z.enum(["specific_date", "asap", "flexible"]),
      date: z.string().date().nullish(),
      daypart: z.enum(["morning", "afternoon", "any"]).nullish(),
    })
    .optional(),
});
type Data = {
  jobType: string;
  message?: string | null;
  postalCode?: string | null;
  appointmentDate?: string | null;
  appointmentSlot?: string | null;
};

export function prepareForm(
  data: Data,
  form: FormData,
  snapshot: PerilexPriceSnapshot | null,
  raw: unknown,
  allowUrgent: boolean,
) {
  const date = /\((\d{4}-\d{2}-\d{2})\)$/.exec(data.appointmentDate ?? "")?.[1];
  // Ruimer dan de lead zelf: wat dringend kan zijn, mag niet ongemerkt bij kantoor wachten.
  const urgent =
    isUrgentLead(data.jobType, data.message) ||
    isEmergencyLead({ job_type: data.jobType }) ||
    dangerWords.test(data.message ?? "") ||
    ["fixed_existing_priority", "fault_review", "safety_call"].includes(snapshot?.route ?? "") ||
    (!!date && date <= amsterdamToday());
  if (urgent && !allowUrgent) return null;
  const postalCode = data.postalCode?.replace(/\s/g, "").toUpperCase() ?? "";
  if (!address.shape.postalCode.safeParse(postalCode).success) return null;
  const base = {
    urgent: String(urgent),
    shownPriceKind: "",
    shownPriceInclVatCents: "",
    preferenceDate: "",
    preferenceBlock: "",
    preferenceKind: "later",
    customerNote: data.message ?? "",
  };
  if (snapshot) {
    const route = snapshot.route;
    if (!route || route === "fixed_existing_standard") return null;
    const parsed = perilexFields.safeParse(raw);
    if (!parsed.success || parsed.data.postalCode.replace(/\s/g, "").toUpperCase() !== postalCode)
      return null;
    const { houseNumber, street, city, planning, customerNote, callbackRequested } = parsed.data;
    const date = planning?.kind === "specific_date" ? planning.date : "";
    if (date == null) return null;
    const [shownRoute, description] = perilexFormRoutes[route];
    const price =
      snapshot.status === "fixed" ? storedPerilexGross(snapshot, snapshot.amountExVatCents) : null;
    const detail = [
      description,
      callbackRequested && "Terugbelverzoek",
      date && planning?.daypart === "morning" && "Voorkeur: ochtend",
      date && planning?.daypart === "afternoon" && "Voorkeur: middag",
    ]
      .filter(Boolean)
      .join("\n");
    return {
      source: "perilex" as const,
      postalCode,
      houseNumber,
      location: { street, city },
      detail,
      fields: {
        ...base,
        shownRoute,
        sparkyService: "perilex",
        customerNote: customerNote ?? "",
        shownPriceKind: price ? "vast" : "",
        shownPriceInclVatCents: String(price ?? ""),
        preferenceKind: date ? "datum" : planning?.kind === "asap" ? "zsm" : "later",
        preferenceDate: date,
        preferenceBlock: date ? "overdag" : "",
      },
    };
  }
  if (data.jobType.startsWith("Afspraak · ")) {
    const houseNumber = scheduleNumber(form.get("addressLine"));
    const slot = /^(0[89]|1\d):00 – (\d\d):00$/.exec(data.appointmentSlot ?? "");
    if (
      !houseNumber ||
      !date ||
      !z.string().date().safeParse(date).success ||
      !slot ||
      Number(slot[2]) !== Number(slot[1]) + 1
    )
      return null;
    const start = Math.floor(Number(slot[1]) / 2) * 2;
    return {
      source: "schedule" as const,
      postalCode,
      houseNumber,
      location: null,
      detail: "Afspraak\nAankomst: " + slot[0],
      fields: {
        ...base,
        shownRoute: "monteur",
        sparkyService: "overig",
        preferenceKind: "datum",
        preferenceDate: date,
        preferenceBlock: String(start).padStart(2, "0") + "-" + (start + 2),
      },
    };
  }
  const houseNumber = form.get("houseNumber");
  const sparkyService = jobs.get(data.jobType);
  if (!sparkyService || typeof houseNumber !== "string" || !number.test(houseNumber.trim()))
    return null;
  return {
    source: "contact" as const,
    postalCode,
    houseNumber: houseNumber.trim(),
    location: null,
    detail: data.jobType,
    fields: { ...base, shownRoute: "offerte_op_afstand", sparkyService },
  };
}
export type PreparedForm = NonNullable<ReturnType<typeof prepareForm>>;
