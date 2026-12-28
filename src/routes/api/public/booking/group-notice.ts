import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/booking/group-notice")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { handleGroupNotice } = await import("@/lib/group-notice.server");
        return handleGroupNotice(request);
      },
    },
  },
});
