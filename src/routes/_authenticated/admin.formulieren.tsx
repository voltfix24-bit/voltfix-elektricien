import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { AdminShell } from "@/components/admin/admin-shell";
import { StappenOverzichtScherm } from "@/components/admin/stappen-overzicht";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PERIODES, type Periode } from "@/lib/stappen/contract";
import { getStappenOverzicht } from "@/lib/stappen/overzicht.functions";

export const Route = createFileRoute("/_authenticated/admin/formulieren")({
  head: () => ({
    meta: [
      { title: "Formulieren — VoltFix backoffice" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: FormulierenPagina,
});

function FormulierenPagina() {
  const haalOp = useServerFn(getStappenOverzicht);
  const [dagen, setDagen] = useState<Periode>(30);
  const query = useQuery({
    queryKey: ["admin", "stappen", dagen],
    queryFn: () => haalOp({ data: { dagen } }),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });

  return (
    <AdminShell title="Formulieren" context="Welke stappen bezoekers zien, afmaken en verlaten">
      <div className="mx-auto max-w-5xl space-y-4">
        <div className="grid grid-cols-3 gap-2 sm:flex" role="group" aria-label="Periode">
          {PERIODES.map((p) => (
            <Button
              key={p}
              type="button"
              variant={dagen === p ? "default" : "outline"}
              aria-pressed={dagen === p}
              className="min-h-11"
              onClick={() => setDagen(p)}
            >
              {p} dagen
            </Button>
          ))}
        </div>
        {query.isError ? (
          <Card className="p-4" role="alert">
            <p className="font-semibold">De cijfers konden niet worden geladen</p>
            <Button className="mt-3 min-h-11" variant="outline" onClick={() => query.refetch()}>
              Opnieuw proberen
            </Button>
          </Card>
        ) : query.data ? (
          <div className={query.isPlaceholderData ? "opacity-60" : undefined}>
            <StappenOverzichtScherm overzicht={query.data} />
          </div>
        ) : (
          <p className="text-sm text-muted-foreground" role="status">
            Cijfers laden…
          </p>
        )}
      </div>
    </AdminShell>
  );
}
