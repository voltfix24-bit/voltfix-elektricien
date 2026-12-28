import { createFileRoute, notFound } from "@tanstack/react-router";

import { StappenOverzichtScherm } from "@/components/admin/stappen-overzicht";
import type { FormulierCijfers, StappenOverzicht } from "@/lib/stappen/contract";

/** Visuele controle van het stappenoverzicht met verzonnen cijfers; 404 in productie. */
export const Route = createFileRoute("/dev-preview/formulieren")({
  ssr: false,
  beforeLoad: () => {
    if (import.meta.env.PROD) throw notFound();
  },
  head: () => ({
    meta: [
      { title: "Formulieren preview (dev only)" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: Preview,
});

const perDag = Array.from({ length: 30 }, (_, i) => ({
  dag: new Date(Date.UTC(2026, 10, 29 + i)).toISOString().slice(0, 10),
  gestart: [4, 6, 3, 8, 5, 2, 0][i % 7]!,
  verzonden: [1, 2, 0, 3, 1, 1, 0][i % 7]!,
}));
const som = (sleutel: "gestart" | "verzonden") => perDag.reduce((n, d) => n + d[sleutel], 0);

/** De tellingen kloppen onderling: gestart = verzonden + afgehaakt + bezig + doorverwezen. */
const groepenkast: FormulierCijfers = {
  formulier: "groepenkast",
  versie: "huidig-1",
  gestart: som("gestart"),
  verzonden: som("verzonden"),
  bezig: 3,
  doorverwezen: 9,
  afgehaakt: som("gestart") - som("verzonden") - 12,
  metFout: 2,
  mediaanSeconden: 245,
  stappen: [
    { code: "pakket", bereikt: 122, voltooid: 101, gestopt: 17, mediaanSeconden: 40 },
    { code: "opties", bereikt: 101, voltooid: 90, gestopt: 9, mediaanSeconden: 35 },
    { code: "foto", bereikt: 90, voltooid: 58, gestopt: 29, mediaanSeconden: 70 },
    { code: "moment", bereikt: 58, voltooid: 52, gestopt: 5, mediaanSeconden: 30 },
    { code: "gegevens", bereikt: 52, voltooid: 41, gestopt: 11, mediaanSeconden: 55 },
    { code: "overzicht", bereikt: 41, voltooid: 35, gestopt: 4, mediaanSeconden: 20 },
  ],
  perDag,
  herkomst: [
    { herkomst: "ads", gestart: 41, verzonden: 13 },
    { herkomst: "organic", gestart: 22, verzonden: 8 },
    { herkomst: null, gestart: 59, verzonden: 14 },
  ],
  apparaat: [
    { apparaat: "mobile", gestart: 47, verzonden: 14 },
    { apparaat: "desktop", gestart: 16, verzonden: 7 },
    { apparaat: null, gestart: 59, verzonden: 14 },
  ],
};
const overzicht: StappenOverzicht = {
  actief: true,
  eersteMeting: "2026-11-29T09:00:00Z",
  vanaf: "2026-11-28T23:00:00Z",
  tot: "2026-12-28T23:00:00Z",
  formulieren: [
    groepenkast,
    {
      ...groepenkast,
      formulier: "perilex",
      gestart: 4,
      verzonden: 1,
      afgehaakt: 3,
      bezig: 0,
      doorverwezen: 0,
      metFout: 0,
      stappen: [
        { code: "situatie", bereikt: 4, voltooid: 2, gestopt: 2, mediaanSeconden: 25 },
        { code: "foto", bereikt: 2, voltooid: 1, gestopt: 1, mediaanSeconden: 40 },
        { code: "moment", bereikt: 1, voltooid: 1, gestopt: 0, mediaanSeconden: 30 },
        { code: "gegevens", bereikt: 1, voltooid: 1, gestopt: 0, mediaanSeconden: 45 },
        { code: "overzicht", bereikt: 1, voltooid: 1, gestopt: 0, mediaanSeconden: 15 },
      ],
      perDag: perDag.map((d, i) => ({
        dag: d.dag,
        gestart: i > 25 ? 1 : 0,
        verzonden: i === 27 ? 1 : 0,
      })),
      herkomst: [{ herkomst: null, gestart: 4, verzonden: 1 }],
      apparaat: [{ apparaat: null, gestart: 4, verzonden: 1 }],
    },
  ],
};

function Preview() {
  const leeg =
    typeof window !== "undefined" && new URLSearchParams(window.location.search).has("leeg");
  return (
    <main className="mx-auto max-w-5xl p-4">
      <StappenOverzichtScherm
        overzicht={
          leeg ? { ...overzicht, actief: false, eersteMeting: null, formulieren: [] } : overzicht
        }
      />
    </main>
  );
}
