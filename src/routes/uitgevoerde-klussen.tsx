import { createFileRoute } from "@tanstack/react-router";

import { JobsPage } from "@/components/jobs-page";
import { absoluteUrl, altLinks, breadcrumbSchema, ldScript, pageMeta } from "@/lib/seo";

const path = "/uitgevoerde-klussen";

export const Route = createFileRoute("/uitgevoerde-klussen")({
  head: () => ({
    meta: pageMeta({
      title: "Uitgevoerde Klussen Elektricien Amsterdam | VoltFix",
      description:
        "Echte klussen van VoltFix in Amsterdam en omgeving: van een cv-ketel op storing door slechte aarding tot een kapperszaak zonder stroom.",
      path,
      locale: "nl",
    }),
    links: [{ rel: "canonical", href: absoluteUrl(path) }, ...altLinks("/uitgevoerde-klussen")],
    scripts: [
      ldScript(
        breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Uitgevoerde klussen", path },
        ]),
      ),
    ],
  }),
  component: () => <JobsPage lang="nl" />,
});
