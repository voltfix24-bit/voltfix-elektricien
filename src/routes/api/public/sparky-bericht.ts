import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { diensten } from "@/lib/sparky/contract";

// Alleen onbekende vragen komen in aanmerking voor de optionele serverclassificatie.
const vorm = z.object({
  tekst: z.string().trim().min(1).max(400),
  taal: z.enum(["nl", "en"]),
  dienst: z.enum(diensten).optional(),
});
const antwoord = (inhoud: unknown, status = 200) =>
  Response.json(inhoud, { status, headers: { "Cache-Control": "no-store" } });
const staatAan = async () => (await import("@/lib/sparky/schakelaar.server")).sparkyStaatAan();

export const Route = createFileRoute("/api/public/sparky-bericht")({
  server: {
    handlers: {
      /** Alleen de goedgekeurde antwoorden, met de bedragen al ingevuld. Voorstellen blijven hier. */
      GET: async () => {
        if (!(await staatAan())) return antwoord({ code: "uit" }, 403);
        const { goedgekeurd } = await import("@/lib/sparky/antwoord");
        return antwoord(goedgekeurd());
      },
      POST: async ({ request }) => {
        if (!(await staatAan())) return antwoord({ code: "uit" }, 403);
        const ruw = await request.text();
        let json: unknown = null;
        try {
          json = ruw.length <= 4000 ? JSON.parse(ruw) : null;
        } catch {
          /* hieronder afgewezen */
        }
        const p = vorm.safeParse(json);
        if (!p.success) return antwoord({ code: "ongeldig" }, 400);
        const { behandelBericht } = await import("@/lib/sparky/bericht.server");
        return antwoord(await behandelBericht(request, p.data));
      },
    },
  },
});
