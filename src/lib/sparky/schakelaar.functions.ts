import { createServerFn } from "@tanstack/react-start";
import type { SparkyPlek } from "./schakelaar";

const leesStand = createServerFn({ method: "GET" }).handler(async () => {
  const { sparkyAan } = await import("./schakelaar.server");
  return sparkyAan();
});
/** Gaat er iets mis, dan staat Sparky uit en werkt de website zoals altijd. */
export async function getSparkyPlekken(): Promise<SparkyPlek[]> {
  try {
    return await leesStand();
  } catch {
    return [];
  }
}
