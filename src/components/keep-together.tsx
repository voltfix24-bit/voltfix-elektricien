import { type ReactNode } from "react";

const TOKEN = /(\b\d-(?:fase|phase)\b|\bNEN \d{4}\b|\b0800 9009\b|\b06(?: \d{2}){4}\b)/;

/** Houdt aanduidingen als "3-fase", "NEN 1010" en telefoonnummers in lopende tekst op één regel. */
export function keepTogether(content: ReactNode): ReactNode {
  if (typeof content !== "string") return content;
  const parts = content.split(TOKEN);
  if (parts.length === 1) return content;
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <span key={i} className="whitespace-nowrap">
        {part}
      </span>
    ) : (
      part
    ),
  );
}
