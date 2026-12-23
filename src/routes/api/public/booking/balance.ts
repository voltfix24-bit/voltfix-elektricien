import { createFileRoute } from "@tanstack/react-router";

/** Alleen server-naar-server vanuit VoltFix Booking: ondertekend, zonder CORS en standaard uit. */
export const Route = createFileRoute("/api/public/booking/balance")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { handleBookingBalance } = await import("@/lib/booking-balance.server");
        return handleBookingBalance(request, async (fn, args) => {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          return supabaseAdmin.rpc(fn as never, args as never);
        });
      },
    },
  },
});
