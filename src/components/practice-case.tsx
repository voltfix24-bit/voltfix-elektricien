import { Link } from "@tanstack/react-router";

import { type CaseId, getCase, practiceCases } from "@/data/cases";

/** Eén echte klus als blok binnen de lopende tekst van een dienstpagina. */
export function PracticeCase({ id, lang = "nl" }: { id: CaseId; lang?: "nl" | "en" }) {
  const en = lang === "en";
  const c = getCase(id, lang);
  const photo = practiceCases.find((p) => p.id === id)?.photo;
  return (
    <>
      <h2>
        {en ? "From our work: " : "Uit de praktijk: "}
        {c.title.charAt(0).toLowerCase() + c.title.slice(1)}
      </h2>
      {photo && (
        <img
          src={photo.src}
          srcSet={photo.srcSet}
          sizes="(min-width: 768px) 720px, 100vw"
          alt={en ? photo.altEn : photo.altNl}
          width={1200}
          height={900}
          loading="lazy"
          decoding="async"
          className="my-5 aspect-[4/3] w-full rounded-xl border border-border object-cover"
        />
      )}
      <p>
        {c.text}{" "}
        <Link
          to={en ? "/en-gb/recent-jobs" : "/uitgevoerde-klussen"}
          className="font-medium text-primary underline underline-offset-4"
        >
          {en ? "See more of our jobs" : "Bekijk meer klussen"}
        </Link>
        .
      </p>
    </>
  );
}
