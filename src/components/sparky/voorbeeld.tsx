/** Kleine tekeningen: wat we op een foto willen zien, en 1 of 3 fasen. */
const smal = (x: number, y: number) => <path key={`${x}-${y}`} d={`M${x} ${y}v13`} />;

export function Fasen({ drie }: { drie: boolean }) {
  return (
    <svg className="fasen" viewBox="0 0 92 46" aria-hidden="true">
      <rect
        x="1.5"
        y="1.5"
        width="89"
        height="43"
        rx="5"
        fill="#fff"
        stroke="#330295"
        strokeWidth="2"
      />
      <rect
        x="8"
        y="10"
        width={drie ? 40 : 20}
        height="26"
        rx="3"
        fill="#FFC928"
        stroke="#330295"
        strokeWidth="2"
      />
      <g stroke="#330295" strokeWidth="3.4" strokeLinecap="round">
        {(drie ? [13, 23, 33, 43] : [13, 23]).map((x) => smal(x, 16))}
      </g>
      <g stroke="#9A86D6" strokeWidth="3" strokeLinecap="round">
        {(drie ? [57, 67, 77] : [37, 47, 57, 67, 77]).map((x) => smal(x, 16))}
      </g>
    </svg>
  );
}

export function Voorbeeld({ soort }: { soort: "meterkast" | "typeplaatje" | "tekening" | "plek" }) {
  return (
    <svg className="voorbeeld" viewBox="0 0 320 128" aria-hidden="true">
      <rect width="320" height="128" rx="16" fill="#E9E1FB" />
      {soort === "meterkast" && (
        <>
          <path d="M70 12h16v104H70l-22-10V22z" fill="#A78FE0" />
          <rect x="86" y="12" width="150" height="104" fill="#F6F4FC" />
          <rect
            x="110"
            y="24"
            width="102"
            height="80"
            rx="5"
            fill="#fff"
            stroke="#330295"
            strokeWidth="2.5"
          />
          <rect x="118" y="31" width="86" height="14" rx="3" fill="#FFC928" />
          <path d="M116 51h90v20h-90zM116 78h90v20h-90z" fill="#E9E1FB" />
          <g stroke="#330295" strokeWidth="4" strokeLinecap="round">
            {[124, 136, 148, 162, 174, 186, 198].map((x) => (
              <path key={x} d={`M${x} 56v9M${x} 83v9`} />
            ))}
          </g>
        </>
      )}
      {soort === "typeplaatje" && (
        <>
          <rect
            x="70"
            y="20"
            width="180"
            height="88"
            rx="8"
            fill="#fff"
            stroke="#330295"
            strokeWidth="2.5"
          />
          <path d="M86 40h70" stroke="#330295" strokeWidth="9" strokeLinecap="round" />
          <path
            d="M86 60h104M86 74h84M86 88h50"
            stroke="#B9A7E6"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path d="M206 36v56M213 36v56M224 36v56M231 36v56" stroke="#330295" strokeWidth="3" />
        </>
      )}
      {soort === "tekening" && (
        <>
          <rect
            x="78"
            y="10"
            width="164"
            height="108"
            rx="4"
            fill="#fff"
            stroke="#330295"
            strokeWidth="2.5"
          />
          <path d="M94 26h132v22H116v54H94z" fill="#E9E1FB" stroke="#9A86D6" strokeWidth="2" />
          <g fill="#FFC928" stroke="#330295" strokeWidth="2">
            <circle cx="105" cy="80" r="6" />
            <circle cx="150" cy="37" r="6" />
            <circle cx="204" cy="37" r="6" />
          </g>
          <path d="M136 92h88M136 86v12M224 86v12" stroke="#330295" strokeWidth="2" />
        </>
      )}
      {soort === "plek" && (
        <>
          <path d="M0 98h320v30H0z" fill="#CBBCEE" />
          <rect
            x="134"
            y="42"
            width="52"
            height="38"
            rx="7"
            fill="#fff"
            stroke="#330295"
            strokeWidth="2.5"
          />
          <circle cx="160" cy="61" r="12" fill="#FFC928" stroke="#330295" strokeWidth="2" />
          <path d="M155 61h.01M165 61h.01" stroke="#330295" strokeWidth="4" strokeLinecap="round" />
        </>
      )}
      <g fill="none" stroke="#330295" strokeWidth="4" strokeLinecap="round">
        <path d="M14 30V18a6 6 0 0 1 6-6h12M288 12h12a6 6 0 0 1 6 6v12M306 98v12a6 6 0 0 1-6 6h-12M32 116H20a6 6 0 0 1-6-6V98" />
      </g>
    </svg>
  );
}
