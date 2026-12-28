import { leesSchakelaar } from "./schakelaar";

/** De plekken waar Sparky aan staat. Kantoor zet dit in de omgeving, niet in de code. */
export const sparkyAan = () => leesSchakelaar(process.env["SPARKY_PAGINAS"]);
export const sparkyStaatAan = () => sparkyAan().length > 0;
