/**
 * Donkere weergave. De kleuren zelf staan in styles.css; hier staat alleen wie wat ziet.
 *
 * - Zonder keuze volgt de site het toestel (prefers-color-scheme).
 * - Een handmatige keuze staat in localStorage en wint daarvan, via <html data-theme>.
 * - Interne pagina's blijven altijd licht: daar is niets voor de avond ontworpen.
 */
export type Thema = "light" | "dark";
export const THEMA_SLEUTEL = "vf-thema";
/** Alleen wie een pagina met ?thema=test opent, ziet de testknop. Bezoekers dus niet. */
export const THEMA_TEST_SLEUTEL = "vf-thema-test";

const ALTIJD_LICHT =
  /^\/(admin|auth|inloggen|aanvullen|en-gb\/additional-information|dev-preview|ondertekenen|onboarding|aanmelden|online-boeken|seo-monitor|keyword-tool|conversie-monitor|indexnow|postcode-check|lovable)(\/|$)/;
export const altijdLicht = (pad: string) => ALTIJD_LICHT.test(pad);

/** Draait in <head>, dus vóór de eerste verf. Zo flitst de pagina niet eerst wit op. */
export const themaScript = `(function(){try{var d=document.documentElement,s=localStorage;
if(/[?&]thema=test(&|$)/.test(location.search))s.setItem("${THEMA_TEST_SLEUTEL}","1");
var t=s.getItem("${THEMA_SLEUTEL}");
if(!d.hasAttribute("data-theme")&&(t==="dark"||t==="light"))d.setAttribute("data-theme",t)}catch(e){}})()`;
