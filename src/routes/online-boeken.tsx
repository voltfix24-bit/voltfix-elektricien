import { createFileRoute, Link } from "@tanstack/react-router";
import { absoluteUrl, pageMeta } from "@/lib/seo";
const path = "/online-boeken";
export const Route = createFileRoute("/online-boeken")({
  head: () => ({
    meta: [
      ...pageMeta({
        title: "Online een elektricien boeken | VoltFix",
        description: "Kies een dienst en een beschikbare tijd voor je afspraak met VoltFix.",
        path,
        ogType: "website",
      }),
      { name: "robots", content: "noindex" },
    ],
    links: [{ rel: "canonical", href: absoluteUrl(path) }],
  }),
  component: () => (
    <section className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-3xl font-bold text-primary">Online afspraak maken</h1>
      {import.meta.env.VITE_ONLINE_BOOKING === "true" ? (
        <>
          <p className="mt-3">
            Kies een dienst en tijd. Je ziet het totaalbedrag voordat je boekt.
          </p>
          <iframe
            title="Afspraak plannen bij VoltFix"
            src="https://booking.voltfix.nl/online-boeken"
            className="mt-4 h-[min(85dvh,960px)] w-full rounded-xl border bg-white"
            referrerPolicy="no-referrer"
          />
          <a className="block py-3 underline" href="https://booking.voltfix.nl/online-boeken">
            Planner in een eigen venster openen
          </a>
        </>
      ) : (
        <p>Online boeken is nog niet beschikbaar.</p>
      )}
      <Link className="underline" to="/contact">
        Contact opnemen
      </Link>
    </section>
  ),
});
