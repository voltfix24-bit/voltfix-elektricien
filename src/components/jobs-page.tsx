import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

import { CtaBand } from "@/components/cta-band";
import { CtaButtons } from "@/components/cta-buttons";
import { Testimonials } from "@/components/testimonials";
import { TrustRow } from "@/components/trust-row";
import { practiceCases } from "@/data/cases";

export function JobsPage({ lang }: { lang: "nl" | "en" }) {
  const en = lang === "en";
  return (
    <>
      <section className="relative overflow-hidden bg-primary text-primary-foreground">
        <div className="absolute inset-0 bg-grid-brand opacity-50" aria-hidden />
        <div className="relative mx-auto max-w-6xl px-4 py-14">
          <h1 className="max-w-3xl text-4xl font-bold leading-tight text-balance text-white sm:text-5xl">
            {en ? "Recent jobs in and around Amsterdam" : "Uitgevoerde klussen in Amsterdam en omgeving"}
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-white/85">
            {en
              ? "What was wrong, what we found and how we solved it. Real jobs, without customer names or addresses."
              : "Wat was het probleem, wat vonden we en hoe is het opgelost? Echte klussen, zonder namen of adressen van klanten."}
          </p>
          <div className="mt-7">
            <CtaButtons location="jobs-hero" onBrand />
          </div>
          <div className="mt-8">
            <TrustRow onBrand />
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-6 px-4 py-14 md:grid-cols-2">
        {practiceCases.map((c) => {
          const text = c[lang];
          return (
            <article
              key={c.id}
              id={c.id}
              className="flex scroll-mt-24 flex-col overflow-hidden rounded-xl border border-border bg-background p-6"
            >
              {c.photo && (
                <img
                  src={c.photo.src}
                  srcSet={c.photo.srcSet}
                  sizes="(min-width: 768px) 560px, 100vw"
                  alt={en ? c.photo.altEn : c.photo.altNl}
                  width={1200}
                  height={900}
                  loading="lazy"
                  decoding="async"
                  className="-mx-6 -mt-6 mb-5 aspect-[4/3] w-[calc(100%+3rem)] max-w-none object-cover"
                />
              )}
              <h2 className="text-xl font-bold text-foreground">{text.title}</h2>
              <p className="mt-3 flex-1 leading-relaxed text-muted-foreground">{text.text}</p>
              <Link
                to={en ? c.enPath : c.nlPath}
                className="mt-4 inline-flex min-h-11 items-center gap-1 font-semibold text-primary underline-offset-4 hover:underline"
              >
                {text.linkLabel}
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden />
              </Link>
            </article>
          );
        })}
      </section>

      <Testimonials />
      <CtaBand location="jobs-cta" />
    </>
  );
}
