import type { GroupLocale } from "@/lib/groepenkast";
import { isBlockedPhoneRegion } from "@/lib/phone-region";

/**
 * Controle van de contactstap in de aanvraagvensters. Geeft precies één veld
 * met een eigen melding terug, zodat de klant ziet wat er moet veranderen.
 * De server blijft de laatste controle.
 */
export type ContactField = "name" | "phone" | "email";
export type ContactIssue = { field: ContactField; text: string };

export function contactIssue(
  values: { name: string; phone: string; email: string },
  lang: GroupLocale,
): ContactIssue | null {
  const en = lang === "en";
  if (values.name.trim().length < 2) {
    return {
      field: "name",
      text: en ? "Enter your name (at least 2 letters)." : "Vul je naam in (minimaal 2 letters).",
    };
  }
  if (!/^[0-9+()\s-]{8,20}$/.test(values.phone)) {
    return {
      field: "phone",
      text: en
        ? "Enter a full phone number, using digits, spaces and + ( ) - only."
        : "Vul een volledig telefoonnummer in, met alleen cijfers, spaties en + ( ) -.",
    };
  }
  if (isBlockedPhoneRegion(values.phone)) {
    return {
      field: "phone",
      text: en
        ? "This phone number is not accepted."
        : "Dit telefoonnummer wordt niet geaccepteerd.",
    };
  }
  if (values.email.trim() !== "" && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(values.email.trim())) {
    return {
      field: "email",
      text: en
        ? "Enter a valid email address or leave it empty."
        : "Vul een geldig e-mailadres in of laat het leeg.",
    };
  }
  return null;
}
