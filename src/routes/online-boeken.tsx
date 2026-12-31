import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { absoluteUrl, pageMeta } from "@/lib/seo";
import { plannerUrl } from "@/lib/planner-url";
const path = "/online-boeken";
export const Route = createFileRoute("/online-boeken")({
  beforeLoad: ({ location }) => {
    if (import.meta.env.VITE_ONLINE_BOOKING === "true") {
      const lang = new URLSearchParams(location.searchStr).get("lang");
      throw redirect({ href: plannerUrl(lang), statusCode: 302 });
    }
  },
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
      <p>Online boeken is nog niet beschikbaar.</p>
      <Link className="underline" to="/contact">
        Contact opnemen
      </Link>
    </section>
  ),
});
