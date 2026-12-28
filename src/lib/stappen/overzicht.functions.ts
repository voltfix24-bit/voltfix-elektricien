import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { StappenOverzicht } from "./contract";

export const getStappenOverzicht = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ dagen: z.union([z.literal(7), z.literal(30), z.literal(90)]) }).strict())
  .handler(async ({ context, data }): Promise<StappenOverzicht> => {
    const { data: admin, error } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (error) throw new Error(error.message);
    if (!admin) throw new Error("Geen beheerdersrechten.");
    const { overzicht } = await import("./overzicht.server");
    return overzicht(data.dagen);
  });
