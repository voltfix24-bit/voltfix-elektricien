import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/track/stap")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { ontvangStap } = await import("@/lib/stappen/ontvangst.server");
        return ontvangStap(request);
      },
    },
  },
});
