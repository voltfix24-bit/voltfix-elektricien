import type { Apparaat, Kamer } from "./contract";

/**
 * Het getekende huis, overgenomen uit docs/sparky/ontwerp.html.
 * Alleen vaste SVG-delen, nooit invoer van een klant.
 */
export type Uitsnede = [number, number, number, number];
/** x, y, eigen wand (of 0), plek van de lamp, plek van de naam, apparaten, meubels, uitsnede. */
export type KamerTekening = [
  number,
  number,
  string | 0,
  number,
  [number, number],
  Partial<Record<Apparaat, [number, number]>>,
  string,
  Uitsnede?,
];

/* prettier-ignore */
export const APPARAAT_TEKENING: Record<Apparaat, [number, number, string]> = { // tekening per apparaat: [breed, hoog, svg]
  kookplaat: [30, 5, '<rect class="v" width="30" height="4" rx="1.500"/><path class="v" d="M4-7h11v6H4z"/><path class="d" d="M15-5h6"/>'], oven: [28, 24, '<rect class="v" width="28" height="24" rx="2"/><rect class="y" x="5" y="9" width="18" height="11" rx="2"/><path class="d" d="M6 5h2M13 5h2M20 5h2"/>'],
  vaatwasser: [24, 24, '<rect class="v" width="24" height="24" rx="2"/><path class="d" d="M5 5h9M18 5h1"/><circle class="d" cx="12" cy="15" r="5.500"/><circle class="d" cx="12" cy="15" r="2"/>'], quooker: [16, 18, '<path class="d" style="stroke-width:3" d="M5 18V7a4 4 0 0 1 8 0v3"/><path class="d" d="M2 12h3M11 13.500v1M15 13.500v1"/>'],
  afzuigkap: [34, 20, '<path class="v" d="M12 0h10v9l11 7v4H1v-4l11-7z"/><path class="d" d="M8 16.500h18"/>'], koelkast: [24, 50, '<rect class="v" width="24" height="50" rx="3"/><path class="d" d="M0 18h24M5 10v4M5 23v8"/>'],
  wasmachine: [30, 34, '<rect class="v" width="30" height="34" rx="3"/><path class="d" d="M5 6h7M22 6h3M0 10h30"/><circle class="y" cx="15" cy="21.500" r="8"/><path class="d" d="M9 22c3-3 4 2 7 0s3-1 5 0"/>'], droger: [30, 34, '<rect class="v" width="30" height="34" rx="3"/><path class="d" d="M5 6h3M22 6h3M0 10h30"/><circle class="y" cx="15" cy="21.500" r="8"/><path class="d" d="M11 25c-2-3 2-4 0-7M15 25c-2-3 2-4 0-7M19 25c-2-3 2-4 0-7"/>'],
  boiler: [20, 32, '<path class="d" d="M6 28v7M14 28v7"/><rect class="v" width="20" height="30" rx="6"/><circle class="y" cx="10" cy="20" r="4"/><path class="d" d="M10 20l2-2"/>'], cv: [24, 28, '<path class="d" d="M6 26v7M12 26v7M18 26v7"/><rect class="v" width="24" height="28" rx="2"/><path class="y" d="M12 6c4 4 4 9 0 9s-4-4-1-6z"/><path class="d" d="M6 21h12"/>'],
  vloer: [66, 5, '<path class="d" style="stroke-width:2.400" d="M0 3c3-4 6-4 9 0s6 4 9 0 6-4 9 0 6 4 9 0 6-4 9 0 6 4 9 0 6-4 9 0"/>'], handdoek: [18, 32, '<path class="d" style="stroke-width:2.400" d="M2 0v32M16 0v32M2 4h14M2 24h14M2 29h14"/><rect class="v" x="4" y="7" width="10" height="13"/>'], ventilator: [18, 18, '<circle class="v" cx="9" cy="9" r="9"/><path class="d" d="M9 9c-5-2-3-6 0-6M9 9c5 2 3 6 0 6M9 9c2-5 6-3 6 0M9 9c-2 5-6 3-6 0"/>'],
  tv: [42, 28, '<rect class="v" width="42" height="25" rx="2"/><path class="y" d="M17 8l10 5-10 5z"/><path class="d" d="M13 28h16M21 25v3"/>'], dimmer: [12, 12, '<rect class="v" width="12" height="12" rx="2.500"/><circle class="y" cx="6" cy="6" r="3"/>'], airco: [36, 12, '<rect class="v" width="36" height="12" rx="3"/><path class="d" d="M5 8.500h26M9 15l-2 4M18 15v4M27 15l2 4"/>'],
  zon: [34, 15, '<path class="v" d="M8 0h26l-8 15H0z"/><path class="d" d="M4 7.500h26M17 0L9 15M25.500 0l-8 15"/>'], tuinhuis: [46, 40, '<path class="v" d="M4 15h38v25H4z"/><path class="v" d="M0 16L23 0l23 16z"/><path class="d" d="M9 40V24h11v16"/><rect class="y" x="26" y="23" width="11" height="9"/>'], buitenlicht: [16, 42, '<path class="d" style="stroke-width:2.600" d="M8 42V14M4 42h8"/><circle class="straal" cx="8" cy="8" r="14"/><path class="y" d="M3 4h10l-2 10H5z"/><path class="d" d="M1 4L8 0l7 4z"/>'],
  buitenstop: [14, 22, '<path class="d" d="M7 14v8"/><rect class="v" width="14" height="14" rx="3"/><path class="p" d="M4 7h1M9 7h1"/>'], laadpaal: [20, 32, '<rect class="v" width="14" height="32" rx="3"/><path class="y" d="M8 5l-4 7h3l-1 5 4-7H7z"/><path class="d" d="M14 20c8 0 2 9 10 6"/>'], deurbel: [14, 26, '<rect class="v" x="1" width="12" height="26" rx="2"/><circle class="y" cx="7" cy="9" r="3.500"/><path class="d" d="M4 18h6"/>'],
  stop: [12, 12, '<rect class="v" width="12" height="12" rx="2.500"/><circle class="d" cx="6" cy="6" r="3.500"/><path class="p" d="M4.300 6h.5M7.200 6h.5"/>'], stops: [25, 12, '<rect class="v" width="25" height="12" rx="2.500"/><circle class="d" cx="6.500" cy="6" r="3.500"/><circle class="d" cx="18.500" cy="6" r="3.500"/><path class="p" d="M4.800 6h.5M7.700 6h.5M16.800 6h.5M19.700 6h.5"/>'],
  licht: [20, 24, '<path class="d" d="M10 0v9"/><path class="v" d="M10 8c6 0 9 5 9 9H1c0-4 3-9 9-9z"/><path class="y" d="M6 17a4 4 0 0 0 8 0z"/>']
};
/* prettier-ignore */
export const KAMER_TEKENING: Record<Kamer, KamerTekening> = { // plek in huis: [x, y, wand, lampx, naamplek, apparaten, meubels, uitsnede]
  zolder: [72, 6, '<path class="wand" d="M-66 82V64H-32V46H0V28H36V12H74V0H122V12H160V28H196V46H228V64H262V82z"/>', 98, [6, 48], { cv: [14, 53], ventilator: [124, 34], stop: [160, 60], zon: [161, 13] }, '<path class="m" d="M52 62h22v20H52zM60 48h16v14H60zM126 64h18v18h-18z"/><path class="ml" d="M52 69h22M126 71h18"/>', [70, 1, 200, 91]],
  slaapkamer: [10, 88, 0, 104, [7, 15], { stop: [18, 50], stops: [126, 52], airco: [118, 7] }, '<path class="m" d="M42 46h5v36h-5zM47 64h66v14H47zM50 56h17v8H50z"/><path class="mz" d="M70 58h43v10H70z"/><path class="ml" d="M110 78v4M50 78v4"/>'],
  badkamer: [170, 88, 0, 87, [7, 15], { ventilator: [104, 6], boiler: [134, 6], handdoek: [70, 38], stop: [122, 44], vloer: [66, 76] }, '<path class="m" d="M8 56h52v10a10 10 0 0 1-10 10H18A10 10 0 0 1 8 66z"/><path class="ml" d="M14 56V38a5 5 0 0 1 10 0v2M16 76v5M52 76v5M106 60v14"/><path class="m" d="M94 55h24l-4 7H98z"/><circle class="mz" cx="106" cy="40" r="9"/>'],
  woonkamer: [10, 170, 0, 102, [7, 15], { dimmer: [16, 28], stop: [40, 28], stops: [68, 62], tv: [104, 37], airco: [118, 7] }, '<path class="m" d="M10 50h50v26H10z"/><path class="mz" d="M6 58h9v20H6zM55 58h9v20h-9zM15 64h40v8H15z"/><path class="m" d="M98 66h54v12H98z"/><path class="ml" d="M104 78v4M146 78v4M125 66v12M12 78v4M58 78v4"/>'],
  keuken: [170, 170, 0, 66, [7, 15], { koelkast: [7, 31], vaatwasser: [36, 58], stop: [40, 32], quooker: [68, 34], oven: [97, 58], kookplaat: [96, 49], afzuigkap: [94, 7], stops: [130, 32] }, '<path class="m" d="M62 58h33v24H62zM127 58h28v24h-28z"/><path class="mz" d="M34 53h122v5H34z"/><path class="ml" d="M78 58v24M132 64v6M74 64v6M82 64v6"/>'],
  washok: [10, 252, 0, 70, [7, 15], { wasmachine: [10, 47], droger: [44, 47], cv: [92, 7], boiler: [130, 6], stop: [36, 27] }, '<path class="m" d="M96 62h30l-3 19h-24z"/><path class="mz" d="M100 62c0-9 7-3 9-8 4 3 9-1 12 8z"/><path class="ml" d="M102 68v8M111 68v8M120 68v8M140 48v33M136 81h8"/>'],
  meterkast: [170, 252, 0, 88, [7, 15], {}, '<path class="m" d="M12 50h20v14H12z"/><circle class="mz" cx="22" cy="57" r="4"/><path class="ml" d="M16 64v18M28 64v18M48 82V34M42 82h12M42 82l2-10h8l2 10"/><rect class="v" x="100" y="6" width="54" height="70" rx="3"/><rect class="y" x="106" y="11" width="42" height="15" rx="2"/><path class="ml" d="M111 18.500h20M137 18.500h6"/><path class="mz" d="M105 32h44v17h-44zM105 54h44v17h-44z"/><path class="schak" d="M110 36v6M118 36v6M126 36v6M135 36v6M144 36v6M110 58v6M118 58v6M126 58v6M135 58v6M144 58v6"/>'],
  buiten: [60, 334, '<path class="wand gras" d="M-60 0H280V38a22 22 0 0 1-22 22H-38a22 22 0 0 1-22-22z"/>', 0, [-48, 24], { deurbel: [8, 28], buitenlicht: [34, 12], tuinhuis: [66, 14], buitenstop: [122, 32], laadpaal: [146, 22] }, '<path class="m" d="M172 46l5-12h24l8 12h6v7h-46z"/><circle class="mz" cx="182" cy="53" r="4.500"/><circle class="mz" cx="206" cy="53" r="4.500"/>', [60, 330, 224, 64]]
};

export const HEEL_HUIS: Uitsnede = [0, 0, 340, 398];
export const uitsnedeVan = (kamer: Kamer | null): Uitsnede =>
  kamer
    ? (KAMER_TEKENING[kamer][7] ?? [KAMER_TEKENING[kamer][0], KAMER_TEKENING[kamer][1], 160, 82])
    : HEEL_HUIS;
