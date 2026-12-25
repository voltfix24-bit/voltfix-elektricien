import { createFileRoute } from "@tanstack/react-router";

import { JobsPage } from "@/components/jobs-page";
import { absoluteUrl, altLinks, breadcrumbSchema, ldScript, pageMeta } from "@/lib/seo";

const path = "/en-gb/recent-jobs";

export const Route = createFileRoute("/en-gb/recent-jobs")({
  head: () => ({
    meta: pageMeta({
      title: "Recent Electrician Jobs in Amsterdam | VoltFix",
      description:
        "Real jobs by VoltFix in and around Amsterdam: from a boiler fault caused by poor earthing to a hair salon without power.",
      path,
      locale: "en",
    }),
    links: [{ rel: "canonical", href: absoluteUrl(path) }, ...altLinks("/uitgevoerde-klussen")],
    scripts: [
      ldScript(
        breadcrumbSchema([
          { name: "Home", path: "/en-gb" },
          { name: "Recent jobs", path },
        ]),
      ),
    ],
  }),
  component: () => <JobsPage lang="en" />,
});
