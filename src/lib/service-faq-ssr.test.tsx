import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ServiceFaq } from "@/components/service-faq";
import { createMemoryHistory, createRootRoute, createRouter, RouterProvider } from "@tanstack/react-router";
import { localBusinessSchema } from "./seo";

describe("leesbaar zonder JavaScript", () => {
  it("elk gesloten FAQ-antwoord staat in de server-HTML", async () => {
    const root = createRootRoute({ component: () => <ServiceFaq faqs={[{ q: "Vraag een", a: "Antwoord een" }, { q: "Vraag twee", a: "Antwoord twee" }]} /> });
    const router = createRouter({ routeTree: root, history: createMemoryHistory({ initialEntries: ["/"] }) });
    await router.load();
    const html = renderToStaticMarkup(<RouterProvider router={router as never} />).replace(/\u00a0/g, " ");
    expect(html).toContain("Antwoord een");
    expect(html).toContain("Antwoord twee");
  });
  it("zoekmachinegegevens noemen geen straatadres of bezoeklocatie", () => {
    for (const locale of ["nl", "en"] as const) {
      expect(JSON.stringify(localBusinessSchema(locale))).not.toMatch(/Lennepkade|streetAddress|Bezoek|Visiting/);
    }
  });
});
