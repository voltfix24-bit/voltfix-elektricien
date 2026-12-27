import { priceCatalogVersionFor } from "@/lib/booking/pricing-catalog";
import type { SparkyDienst } from "./contract";
export function kastForm({
  werkbon: w,
  contact: c,
  fotos,
  idempotencyKey,
}: Parameters<SparkyDienst["verstuur"]>[0]) {
  const f = new FormData(),
    v = w.voorkeur;
  const planning = {
    schemaVersion: 1,
    mode: "preference",
    kind: v.soort === "datum" ? "specific_date" : v.soort === "zsm" ? "asap" : "flexible",
    date: v.soort === "datum" ? v.datum : null,
    daypart:
      v.soort !== "datum"
        ? null
        : v.blok === "overdag"
          ? "any"
          : v.blok < "12"
            ? "morning"
            : "afternoon",
  };
  const groupBooking = {
    packageId: "unknown",
    optionIds: [],
    photoReview: fotos.some((x) => x.categorie === "consumer_unit") ? "photo" : "survey",
    postalCode: c.postcode,
    street: c.straat,
    houseNumber: c.huisnummer,
    city: c.plaats,
    planning,
  };
  for (const [k, value] of Object.entries({
    name: c.naam,
    phone: c.telefoon,
    email: c.email,
    postalCode: c.postcode,
    locale: w.taal,
    jobType: "Groepenkast",
    bookingService: "groepenkast",
    catalogVersion: priceCatalogVersionFor("groepenkast"),
    idempotencyKey,
    groupBooking: JSON.stringify(groupBooking),
    groepenkastV1: JSON.stringify(w.groepenkastV1),
    appointmentSlot: v.soort === "datum" ? v.blok : "",
    whatsapp: String(c.whatsapp),
  }))
    f.set(k, value);
  for (const x of fotos) {
    f.append("attachments", x.bestand);
    f.append("category", x.categorie);
  }
  return f;
}
