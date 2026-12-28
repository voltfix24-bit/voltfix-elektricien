const BOL =
  "M42 15a19 19 0 0 0-11.5 34.1c2.4 1.9 3.5 4 3.5 6.9h16c0-2.9 1.1-5 3.500-6.9A19 19 0 0 0 42 15z";

/** Sparky zelf: hoe meer hij weet, hoe harder hij brandt. */
export function Lamp({ sterkte, aan = false }: { sterkte: number; aan?: boolean }) {
  return (
    <div
      className={`lamp${aan ? " aan" : ""}`}
      style={{ "--l": sterkte } as React.CSSProperties}
      aria-hidden="true"
    >
      <svg viewBox="0 0 84 84">
        <g className="stralen">
          <path d="M42 2v7M14 12l5 5M70 12l-5 5M3 38h7M81 38h-7" />
        </g>
        <path className="glas" d={BOL} />
        <path className="gloed" d={BOL} />
        <path className="draad" d="M38 55V43l-4-6 8 4 8-4-4 6v12" />
        <path className="voetje" d="M34 59h16v4H34zM35 65h14v3H35zM38 70h8l-2 4h-4z" />
        <path d={BOL} fill="none" stroke="#330295" strokeWidth="3" />
      </svg>
    </div>
  );
}
