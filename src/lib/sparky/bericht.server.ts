import { antwoordOp } from "./antwoord";
import type { BerichtAntwoord, Dienst, Taal } from "./contract";
import { vindGevaar } from "./gevaar";
import { KENNISBANK, vraagtNaarWet } from "./kennisbank";

export type Vraag = { tekst: string; taal: Taal; dienst?: Dienst };

export async function behandelBericht(request: Request, vraag: Vraag): Promise<BerichtAntwoord> {
  const { tekst, taal, dienst } = vraag;
  const gevaar = vindGevaar(tekst);
  if (gevaar) return { soort: "gevaar", gevaar };
  const vast = antwoordOp(KENNISBANK, tekst, taal, dienst);
  if (vast) return vast;
  const onbekend = { soort: "weet_niet" } as const;
  if (
    vraagtNaarWet(tekst) ||
    process.env.SPARKY_AI !== "aan" ||
    !process.env.OPENAI_API_KEY?.trim()
  )
    return onbekend;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  const verlopen = new Promise<null>((resolve) =>
    controller.signal.addEventListener("abort", () => resolve(null), { once: true }),
  );
  try {
    const poging = async () => {
      const { kies } = await import("./openai.server");
      return controller.signal.aborted ? null : kies(request, vraag, controller.signal);
    };
    return (await Promise.race([poging(), verlopen])) ?? onbekend;
  } catch {
    console.warn("sparky_ai_fout");
    return onbekend;
  } finally {
    clearTimeout(timer);
  }
}
