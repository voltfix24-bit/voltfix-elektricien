import vcaBadge from "@/assets/cert-vca.webp.asset.json";
import isoBadge from "@/assets/cert-iso9001.webp.asset.json";
import leerbedrijfBadge from "@/assets/cert-leerbedrijf.webp.asset.json";
import { useLocale } from "@/lib/i18n";

type Cert = {
  key: string;
  src: string;
  alt: string;
  label: string;
  title: string;
  text: string;
};

const certs: Cert[] = [
  {
    key: "vca",
    src: vcaBadge.url,
    alt: "VCA** gecertificeerd — VoltFix elektricien Amsterdam",
    label: "VCA** gecertificeerd",
    title: "Veilig werken",
    text: "Veiligheid is een vast onderdeel van onze werkwijze, zowel op locatie als binnen onze organisatie.",
  },
  {
    key: "iso",
    src: isoBadge.url,
    alt: "ISO 9001 gecertificeerd — kwaliteitsmanagement VoltFix",
    label: "ISO 9001 gecertificeerd",
    title: "Kwaliteit geborgd",
    text: "We werken volgens vaste processen voor voorbereiding, uitvoering, controle en verbetering.",
  },
  {
    key: "leerbedrijf",
    src: leerbedrijfBadge.url,
    alt: "Erkend leerbedrijf — VoltFix leidt elektriciens op",
    label: "Erkend leerbedrijf",
    title: "Vakmanschap voor de toekomst",
    text: "Als erkend leerbedrijf investeren we actief in de opleiding en ontwikkeling van elektriciens.",
  },
];

/** Compacte trust-strip direct onder de hero. */
export function CertificationStrip() {
  const isEn = useLocale() === "en";
  const labelsEn: Record<string, { label: string; alt: string }> = {
    vca: { label: "VCA** certified", alt: "VCA** certified — VoltFix electrician Amsterdam" },
    iso: { label: "ISO 9001 certified", alt: "ISO 9001 certified — VoltFix quality management" },
    leerbedrijf: { label: "Recognised training company", alt: "Recognised training company — VoltFix trains electricians" },
  };
  const items = isEn ? certs.map((cert) => ({ ...cert, ...labelsEn[cert.key] })) : certs;
  return (
    <section
      id="certificeringen"
      aria-labelledby="cert-strip-heading"
      className="scroll-mt-24 bg-surface"
    >
      <div className="mx-auto max-w-6xl px-4 section-y">
        <div>
          <h2
            id="cert-strip-heading"
            className="t-h2 text-foreground"
          >
            {isEn ? "Certified craftsmanship" : "Gecertificeerd vakmanschap"}
          </h2>
          <p className="mt-1.5 measure t-body text-muted-foreground">
            {isEn ? "Safe, checked and professionally delivered." : "Veilig, gecontroleerd en professioneel uitgevoerd."}
          </p>
        </div>

        <ul
          aria-label={isEn ? "VoltFix certifications and accreditations" : "Certificeringen en erkenningen van VoltFix"}
          className="mx-auto mt-6 grid max-w-3xl auto-rows-fr items-stretch gap-2 min-[480px]:grid-cols-3 sm:mt-8 sm:gap-6"
        >
          {items.map((c) => (
            <li
              key={c.key}
              className="flex h-full min-w-0 items-center gap-4 rounded-xl border border-border bg-background p-3 shadow-sm min-[480px]:flex-col min-[480px]:justify-start min-[480px]:gap-2 min-[480px]:text-center sm:gap-3 sm:p-5"
            >
              <div className="aspect-square w-14 shrink-0 min-[480px]:w-full min-[480px]:max-w-[80px] sm:max-w-[112px]">
                <img
                  src={c.src}
                  alt={c.alt}
                  width={224}
                  height={224}
                  loading="lazy"
                  decoding="async"
                  className="cert-beeld h-full w-full object-contain"
                />
              </div>
              <p className="min-w-0 text-base font-semibold leading-tight text-foreground min-[480px]:text-sm">
                {c.label}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Uitgebreide trust-sectie: drie cards met korte uitleg. */
export function CertificationCards() {
  return (
    <section
      id="vakwerk-vertrouwen"
      aria-labelledby="cert-cards-heading"
      className="scroll-mt-24 bg-surface"
    >
      <div className="mx-auto max-w-6xl px-4 section-y">
        <div className="measure">
          <h2 id="cert-cards-heading" className="t-h2 text-foreground">
            Vakwerk waarop je kunt vertrouwen
          </h2>
          <p className="mt-3 text-muted-foreground">
            Bij VoltFix combineren we praktisch vakmanschap met aantoonbare aandacht voor
            veiligheid, kwaliteit en opleiding.
          </p>
        </div>

        <ul
          aria-label="Onze certificeringen"
          className="mt-10 grid auto-rows-fr items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          {certs.map((c) => (
            <li key={c.key} className="h-full">
              <article
                aria-labelledby={`cert-card-${c.key}-label`}
                className="flex h-full flex-col items-center rounded-2xl border border-border bg-background p-6 text-center shadow-sm transition-colors hover:border-primary/40"
              >
                <div className="aspect-square w-28 shrink-0">
                  <img
                    src={c.src}
                    alt={c.alt}
                    width={280}
                    height={280}
                    loading="lazy"
                    decoding="async"
                    className="cert-beeld h-full w-full object-contain"
                  />
                </div>
                <span
                  id={`cert-card-${c.key}-label`}
                  className="mt-3 inline-block rounded-full bg-butter px-2.5 py-0.5 t-meta font-bold uppercase tracking-wide text-butter-foreground"
                >
                  {c.label}
                </span>
                <h3 className="mt-3 t-h3 text-foreground">{c.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{c.text}</p>
              </article>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Kleine footer-strip met de drie badges naast elkaar. */
export function CertificationFooterMark() {
  const isEn = useLocale() === "en";
  const labelsEn: Record<string, string> = {
    vca: "VCA** certified",
    iso: "ISO 9001 certified",
    leerbedrijf: "Recognised training company",
  };
  return (
    <div className="border-t border-white/15">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-3 px-4 py-5 t-meta text-white/75 sm:flex-row sm:justify-between">
        <span className="font-semibold uppercase tracking-wide text-white/80">
          {isEn ? "Certified & recognised" : "Gecertificeerd & erkend"}
        </span>
        <ul aria-label="Certificeringen" className="flex items-center gap-4 sm:gap-6">
          {certs.map((c) => (
            <li key={c.key} className="flex items-center gap-2">
              <span className="flex h-10 w-10 items-center justify-center cert-plaat rounded-md bg-white/95 p-1">
                <img
                  src={c.src}
                  alt=""
                  aria-hidden="true"
                  width={80}
                  height={80}
                  loading="lazy"
                  decoding="async"
                  className="cert-beeld h-full w-full object-contain"
                />
              </span>
              <span className="text-white/80 sm:inline">
                 <span className="sr-only sm:not-sr-only">{isEn ? labelsEn[c.key] : c.label}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
      <p className="mx-auto max-w-6xl px-4 pb-5 text-center t-meta text-white/80 sm:text-left">
        {isEn
          ? "Also: InstallQ / Sterkin certified installer and member of Techniek Nederland."
          : "Ook: InstallQ / Sterkin gecertificeerd installateur en lid van Techniek Nederland."}
      </p>
    </div>
  );
}
