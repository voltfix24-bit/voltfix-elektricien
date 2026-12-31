// Oude bladwijzers zonder taal houden de browserkeuze van de planner.
export function plannerUrl(lang: string | null) {
  const url = "https://booking.voltfix.nl/online-boeken";
  return lang === "en" || lang === "nl" ? url + "?lang=" + lang : url;
}
