import { useEffect, useRef, useState, type RefObject } from "react";

const rustig = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Zoveel mag er onder de rand vallen voordat we het melden. */
const RAND = 28;

/**
 * Eén vlak dat scrolt: de chat. De klant ziet of er nog iets onder staat, en wat hij opent
 * komt vanzelf in beeld. Lezen in oudere berichten verstoren we niet.
 */
export function useScrollen(
  podium: RefObject<HTMLDivElement | null>,
  laatste: RefObject<HTMLDivElement | null>,
  open: boolean,
) {
  const [meer, zetMeer] = useState(false);
  const klok = useRef(0);

  useEffect(() => {
    const vak = podium.current;
    const spel = vak?.firstElementChild;
    if (!open || !vak || !spel) return;
    const kijk = () => {
      // In een formulier gaat het om de knop: is die in beeld, dan hoeft de klant niet verder.
      const el =
        laatste.current?.querySelector("form.formulier .kn .ja") ??
        laatste.current?.querySelector(".beurt:last-of-type") ??
        laatste.current;
      if (!el) return zetMeer(false);
      zetMeer(el.getBoundingClientRect().bottom - vak.getBoundingClientRect().bottom > RAND);
    };
    kijk();
    const maat = new ResizeObserver(kijk);
    maat.observe(vak);
    maat.observe(spel);
    vak.addEventListener("scroll", kijk, { passive: true });
    return () => {
      maat.disconnect();
      vak.removeEventListener("scroll", kijk);
    };
  }, [open, podium, laatste]);
  useEffect(() => () => clearTimeout(klok.current), []);

  /** Naar het nieuwste bericht, of verder omlaag als dat al in beeld is. */
  const verder = () => {
    const vak = podium.current;
    const el = laatste.current;
    if (!vak || !el) return;
    const boven = el.getBoundingClientRect().top - vak.getBoundingClientRect().top;
    vak.scrollBy({
      top: boven > vak.clientHeight * 0.5 ? boven - 44 : vak.clientHeight * 0.75,
      behavior: rustig() ? "instant" : "smooth",
    });
  };

  /** Klapt er na een tik iets open in hetzelfde bericht, dan komt de knop of de uitleg in beeld. */
  const naTik = (e: React.MouseEvent) => {
    const vak = podium.current;
    const nu = laatste.current;
    const tik = (e.target as Element).closest<HTMLElement>("button,summary");
    if (!vak || !nu || !tik || !nu.contains(tik)) return;
    const hoog = nu.scrollHeight;
    clearTimeout(klok.current);
    // Eerst groeit het vlak uit.
    klok.current = window.setTimeout(() => {
      // Staat de klant in een veld, bijvoorbeeld bij een melding, dan blijft dat in beeld.
      if (document.activeElement?.matches("input,textarea")) return;
      if (laatste.current !== nu || !tik.isConnected || nu.scrollHeight <= hoog + 8) return;
      const doel =
        tik.closest("details[open]") ?? nu.querySelector(".prijskaart .fotoknop, .kn .ja");
      if (!doel) return;
      const [d, v, t] = [doel, vak, tik].map((x) => x.getBoundingClientRect());
      const eronder = d.bottom + 16 - v.bottom;
      // Nooit zo ver dat waar je op tikte uit beeld schuift.
      const ruimte = t.top - v.top - 44;
      const top = Math.min(eronder, ruimte);
      if (top > 4) vak.scrollBy({ top, behavior: rustig() ? "instant" : "smooth" });
    }, 500);
  };
  return { meer, verder, naTik };
}

/** In de chat zoomt niets in: niet met twee vingers en niet met dubbeltikken. */
export function useGeenZoom(vak: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const el = vak.current;
    if (!el) return;
    const stop = (e: Event) => e.preventDefault();
    // Alleen Safari kent deze twee. Andere browsers luisteren naar touch-action in de stijl.
    el.addEventListener("gesturestart", stop);
    el.addEventListener("gesturechange", stop);
    return () => {
      el.removeEventListener("gesturestart", stop);
      el.removeEventListener("gesturechange", stop);
    };
  }, [vak]);
}
