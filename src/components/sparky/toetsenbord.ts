import { useEffect, type RefObject } from "react";

/** Houdt de invulbalk boven het toetsenbord, ook op iPhone. */
export function useToetsenbord(vak: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const el = vak.current;
    if (!el) return;
    const vv = window.visualViewport;
    const hoog = () => Math.min(vv?.height ?? innerHeight, innerHeight);
    let vol = hoog();
    let tijd = 0;
    const typt = () => {
      const a = document.activeElement;
      return (
        el.contains(a) &&
        Boolean(a?.matches("input:not([type=checkbox]):not([type=file]),textarea"))
      );
    };
    const pas = () => {
      if (vv && vv.scale > 1.05) return;
      if (!typt()) {
        vol = hoog();
        el.style.height = el.style.top = "";
        delete el.dataset.tikt;
        return;
      }
      el.style.height = `${hoog()}px`;
      el.style.top = `${vv?.offsetTop ?? 0}px`;
      if (vol - hoog() > 100) el.dataset.tikt = "onder";
    };
    const erin = () => {
      if (!typt() || !matchMedia("(pointer:coarse)").matches) return;
      const a = document.activeElement;
      clearTimeout(tijd);
      tijd = window.setTimeout(() => {
        if (document.activeElement !== a) return;
        pas();
        if (!a?.classList.contains("q")) a?.scrollIntoView({ block: "center" });
      }, 420);
    };
    const eruit = () => {
      clearTimeout(tijd);
      tijd = window.setTimeout(pas, 150);
    };
    el.addEventListener("focusin", erin);
    el.addEventListener("focusout", eruit);
    vv?.addEventListener("resize", pas);
    vv?.addEventListener("scroll", pas);
    window.addEventListener("resize", pas);
    return () => {
      clearTimeout(tijd);
      el.removeEventListener("focusin", erin);
      el.removeEventListener("focusout", eruit);
      vv?.removeEventListener("resize", pas);
      vv?.removeEventListener("scroll", pas);
      window.removeEventListener("resize", pas);
    };
  }, [vak]);
}
