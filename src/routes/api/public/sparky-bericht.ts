import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import type { BerichtAntwoord } from "@/lib/sparky/contract";
import { diensten } from "@/lib/sparky/contract";

/**
 * Vragen uit de Sparky-chat. Er wordt niets bewaard of doorgestuurd: het antwoord komt uit de
 * prijslijst en uit de antwoorden die VoltFix heeft goedgekeurd. Weet Sparky het niet, dan zegt hij dat.
 */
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
        const { tekst, taal, dienst } = p.data;
        // Gevaar gaat altijd voor, ook als de browser het gemist heeft.
        const { vindGevaar } = await import("@/lib/sparky/gevaar");
        const gevaar = vindGevaar(tekst);
        if (gevaar) return antwoord({ soort: "gevaar", gevaar } satisfies BerichtAntwoord);
        const { antwoordOp } = await import("@/lib/sparky/antwoord");
        const { KENNISBANK } = await import("@/lib/sparky/kennisbank");
        return antwoord(
          antwoordOp(KENNISBANK, tekst, taal, dienst) ??
            ({ soort: "weet_niet" } satisfies BerichtAntwoord),
        );
      },
    },
  },
});
