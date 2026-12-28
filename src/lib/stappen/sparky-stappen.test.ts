import { expect, it } from "vitest";
import { DIENSTEN } from "../sparky/diensten";
import { STAP_NAMEN } from "./stappen";

it("kent elke vraag van Sparky, zodat een nieuwe vraag niet stil uit de meting valt", () => {
  const vragen = Object.values(DIENSTEN).flatMap((d) => d.vragen.map((v) => `vraag_${v.code}`));
  expect(vragen.length).toBeGreaterThan(20);
  expect(vragen.filter((code) => !(code in STAP_NAMEN.sparky))).toEqual([]);
});
