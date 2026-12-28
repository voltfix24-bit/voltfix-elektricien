import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { useLocale } from "@/lib/i18n";
import { THEMA_SLEUTEL, THEMA_TEST_SLEUTEL, type Thema } from "@/lib/thema";

const nu = (): Thema => {
  const keuze = document.documentElement.getAttribute("data-theme");
  if (keuze === "dark" || keuze === "light") return keuze;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
};

/** Testknop om licht en donker te vergelijken. Verschijnt pas na een bezoek met ?thema=test. */
export function ThemaKnop() {
  const en = useLocale() === "en";
  const [thema, zetThema] = useState<Thema | null>(null);
  useEffect(() => {
    try {
      if (window.localStorage.getItem(THEMA_TEST_SLEUTEL) === "1") zetThema(nu());
    } catch {
      // Geen opslag, dan ook geen testknop.
    }
  }, []);
  if (!thema) return null;
  const donker = thema === "dark";
  const wissel = () => {
    const nieuw: Thema = donker ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", nieuw);
    zetThema(nieuw);
    try {
      window.localStorage.setItem(THEMA_SLEUTEL, nieuw);
    } catch {
      // De keuze geldt dan alleen voor deze pagina.
    }
  };
  const Icoon = donker ? Sun : Moon;
  return (
    <button
      type="button"
      onClick={wissel}
      data-testid="thema-knop"
      className="fixed bottom-[5.5rem] left-4 z-50 inline-flex min-h-12 items-center gap-2 rounded-full border-2 border-ring bg-popover px-4 text-sm font-bold text-popover-foreground"
    >
      <Icoon className="size-5" aria-hidden />
      {donker ? (en ? "Show light" : "Toon licht") : en ? "Show dark" : "Toon donker"}
    </button>
  );
}
