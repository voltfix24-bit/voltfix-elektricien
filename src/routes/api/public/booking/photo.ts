import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/booking/photo")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { handlePhoto } = await import("@/lib/booking-photo.server");
        return handlePhoto(request);
      },
    },
  },
});
