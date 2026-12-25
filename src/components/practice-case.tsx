import { Link } from "@tanstack/react-router";

import { type CaseId, getCase } from "@/data/cases";

/** Eén echte klus als blok binnen de lopende tekst van een dienstpagina. */
export function PracticeCase({ id, lang = "nl" }: { id: CaseId; lang?: "nl" | "en" }) {
  const en = lang === "en";
  const c = getCase(id, lang);
  return (
    <>
      <h2>
        {en ? "From our work: " : "Uit de praktijk: "}
        {c.title.charAt(0).toLowerCase() + c.title.slice(1)}
      </h2>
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
