// Gedeelde onderdelen van de verzwaringsgids (NL en EN).

/** Eigen schematekening: hoofdbeveiliging met één of drie automaten. */
export function MainBreakers({ count, title, values, en = false }: { count: 1 | 3; title: string; values: string; en?: boolean }) {
  const w = 34;
  const start = 100 - (count * w) / 2;
  return (
    <figure className="rounded-xl border border-border bg-surface p-4 text-center">
      <svg viewBox="0 0 200 120" className="mx-auto w-full max-w-[220px]" role="img" aria-label={en ? `${title}: main protection with ${count} ${count === 1 ? "breaker" : "breakers"}` : `${title}: ${count} ${count === 1 ? "automaat" : "automaten"} in de hoofdbeveiliging`}>
        <rect x="20" y="10" width="160" height="100" rx="8" className="fill-background stroke-border" strokeWidth="2" />
        {Array.from({ length: count }, (_, i) => (
          <g key={i}>
            <rect x={start + i * w + 2} y="28" width={w - 4} height="64" rx="3" className="fill-muted stroke-foreground/40" strokeWidth="1.5" />
            <rect x={start + i * w + 11} y="46" width={w - 22} height="22" rx="2" className="fill-primary" />
          </g>
        ))}
      </svg>
      <figcaption className="mt-2 text-sm">
        <strong className="block text-foreground">{title}</strong>
        {values}
      </figcaption>
    </figure>
  );
}

export function Table({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className="w-full text-left text-sm">
        <thead className="bg-surface text-foreground">
          <tr>
            {head.map((h) => (
              <th key={h} scope="col" className="px-4 py-3 font-semibold">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r[0]} className="border-t border-border">
              {r.map((c, i) => (
                <td key={i} className="px-4 py-3">{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
