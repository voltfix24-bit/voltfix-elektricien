#!/usr/bin/env node
/**
 * VoltFix arrival-message checker.
 *
 * De site heeft één aankomstboodschap (NL + EN), besluit eigenaar 25-12-2026:
 *   NL:  "bij spoed binnen 1 uur ter plaatse"
 *   EN:  "on site within 1 hour in emergencies"
 * Bron: src/lib/business.ts → arrivalByPhoneNl/En en arrivalByPhoneSentenceNl/En.
 *
 * Faalt (exit 1) zodra ergens onder src/ of public/ een afwijkende
 * aankomsttekst staat, zoals:
 *   - "binnen 60 minuten", "vaak binnen 30–45 minuten", "within around 30 minutes"
 *   - "30-minute emergency response", "≤ 60 min", "20 – 40 min"
 *   - "binnen het uur", "binnen een half uur", "within the hour"
 *   - de vroegere tekst "aankomsttijd hoor je aan de telefoon"
 *   - processingTime (PT60M) in schema-gegevens
 *   - de oude responsePromise*-constanten of de padbeperking isArrivalByPhonePath
 *
 * Toegestaan:
 *   - de vaste bewoording "binnen 1 uur ter plaatse" / "on site within 1 hour"
 *   - reactie op een aanvraag ("Reactie binnen 60 minuten", fotocontrole binnen 1 uur)
 *   - letterlijke klantcitaten/reviews
 *   - backoffice-, server- en testcode
 *
 * Usage:  node scripts/check-response-promise.mjs
 */

import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();
const SCAN_DIRS = ["src", "public"];
const SCAN_EXT = /\.(tsx?|jsx?|mjs|cjs|md|txt|json|html|css)$/i;

// Reactie op een aanvraag (formulier, terugbellen, fotocontrole, planning) en
// letterlijke reviews: dit is geen aankomstbelofte.
const NON_ARRIVAL_FILES = new Set([
  "src/components/contact-form.tsx",
  "src/components/callback-form.tsx",
  "src/components/price-indicator.tsx",
  "src/components/schedule-picker.tsx",
  "src/components/booking/steps/photo-step.tsx",
  "src/components/groepenkast-trust.tsx",
  "src/lib/groepenkast.ts",
  "src/data/reviews.ts",
  "src/data/featured-reviews.ts",
]);

// Backoffice, server en tests: geen tekst voor bezoekers.
const INTERNAL = /(^|\/)(_authenticated|admin|api|integrations|ui)\/|\.test\.tsx?$|\.server\.ts$|\.functions\.ts$|(^|\/)(ads-|lead-|claim-|telegram|whatsapp-window|form-test)/;

// Tekst vlak vóór de treffer die aangeeft dat het om reageren gaat, niet om aankomst.
const REPLY_CONTEXT = /(reactie( doorgaans)?|reageren( meestal)?|repl(y|ies)|respond)\s*$/i;
// De ene toegestane bewoording: precies "1 uur" / "1 hour" en over ter plaatse zijn.
const STANDARD_NL = /^binnen\s+1\s+uur\s+ter\s+plaatse/i;
const STANDARD_EN_BEFORE = /on\s+site\s*$/i;
// Letterlijke klantcitaten buiten de reviewbestanden (src/lib/i18n.ts).
const QUOTE_CONTEXT = /Op zondagavond stroomstoring|Power outage on a Sunday night/;

const NUM = String.raw`\d{1,3}(?:\s*[-–]\s*\d{1,3})?`;
const MIN = String.raw`(?:min\b|minuten\b|minuut\b|minutes?\b)`;
const BAD_PATTERNS = [
  { re: new RegExp(String.raw`binnen\s+(?:circa\s+|ongeveer\s+|zo'n\s+)?${NUM}\s*${MIN}`, "gi"), why: "aankomst in minuten (NL)" },
  { re: new RegExp(String.raw`within\s+(?:around\s+|about\s+|approx\.?\s+)?${NUM}\s*${MIN}`, "gi"), why: "aankomst in minuten (EN)" },
  { re: /\d{1,3}-(?:minute|minuten)\b/gi, why: "N-minute belofte" },
  { re: /[≤<]\s*\d{1,3}\s*min\b/gi, why: "≤ N min" },
  { re: /\d{1,3}\s*[–-]\s*\d{1,3}\s*min\b/gi, why: "richttijd in minuten" },
  { re: /binnen\s+(?:het|een|1|één)\s+(?:half\s+)?uur\b/gi, why: "aankomst binnen een uur (NL)" },
  { re: /within\s+(?:the|an|a|1|one|half\s+an)\s+hour\b/gi, why: "aankomst binnen een uur (EN)" },
  { re: /binnen\s+(?:[2-9]|twee|drie)\s+uur\s+ter\s+plaatse|on\s+site\s+within\s+(?:[2-9]|two|three)\s+hours/gi, why: "andere termijn dan 1 uur" },
  { re: /aankomsttijd\s+hoor|eerstvolgende\s+(?:beschikbare\s+)?aankomsttijd|next\s+available\s+arrival\s+time|arrival\s+time\s+(?:confirmed\s+)?by\s+phone/gi, why: "vroegere aankomsttekst" },
  { re: /processingTime/g, why: "processingTime in schema" },
  { re: /responsePromise\w*|isArrivalByPhonePath/g, why: "oude belofte-constante of padbeperking" },
];

// De ene bron moet blijven bestaan.
const REQUIRED_STRINGS = [
  { file: "src/lib/business.ts", str: "export const arrivalByPhoneNl" },
  { file: "src/lib/business.ts", str: "export const arrivalByPhoneEn" },
  { file: "src/lib/business.ts", str: "export const arrivalByPhoneSentenceNl" },
  { file: "src/lib/business.ts", str: "export const arrivalByPhoneSentenceEn" },
];

const errors = [];

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    if (entry === "node_modules" || entry.startsWith(".")) continue;
    const p = join(dir, entry);
    const s = statSync(p);
    if (s.isDirectory()) out.push(...walk(p));
    else if (SCAN_EXT.test(entry)) out.push(p);
  }
  return out;
}

function checkFile(path) {
  const rel = relative(ROOT, path).replaceAll("\\", "/");
  if (NON_ARRIVAL_FILES.has(rel) || INTERNAL.test(rel)) return;
  const text = readFileSync(path, "utf8");
  for (const { re, why } of BAD_PATTERNS) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(text)) !== null) {
      const lineStart = text.lastIndexOf("\n", m.index) + 1;
      const lineEnd = text.indexOf("\n", m.index);
      const lineText = text.slice(lineStart, lineEnd === -1 ? undefined : lineEnd);
      if (REPLY_CONTEXT.test(text.slice(lineStart, m.index))) continue;
      if (QUOTE_CONTEXT.test(lineText)) continue;
      if (STANDARD_NL.test(text.slice(m.index, m.index + 60))) continue;
      if (/^within\s+1\s+hour/i.test(m[0]) && STANDARD_EN_BEFORE.test(text.slice(Math.max(0, m.index - 40), m.index))) continue;
      const line = text.slice(0, m.index).split("\n").length;
      errors.push(`${rel}:${line}  "${m[0].replace(/\s+/g, " ")}" — ${why}`);
    }
  }
}

for (const dir of SCAN_DIRS) {
  const abs = join(ROOT, dir);
  try {
    statSync(abs);
  } catch {
    continue;
  }
  for (const f of walk(abs)) checkFile(f);
}

for (const { file, str } of REQUIRED_STRINGS) {
  try {
    const text = readFileSync(join(ROOT, file), "utf8");
    if (!text.includes(str)) errors.push(`[MISSING] ${file}  ontbreekt: "${str}"`);
    else {
      const line = text.split("\n").find((l) => l.includes(str)) ?? "";
      const next = text.slice(text.indexOf(str), text.indexOf(str) + 220).split(";")[0] ?? line;
      if (!/binnen 1 uur ter plaatse|on site within 1 hour/.test(next)) errors.push(`[BRON] ${file}  "${str}" mist de vaste bewoording`);
    }
  } catch {
    errors.push(`[MISSING] ${file}  bestand niet gevonden`);
  }
}

if (errors.length) {
  console.error(`\n✗ Aankomstboodschap-check MISLUKT — ${errors.length} probleem(en):\n`);
  for (const e of errors) console.error("  " + e);
  console.error(
    "\nHerstel: gebruik overal dezelfde aankomstboodschap uit\n" +
      "src/lib/business.ts → arrivalByPhoneNl/En of arrivalByPhoneSentenceNl/En\n" +
      "(24/7 bereikbaar, bij spoed binnen 1 uur ter plaatse).\n",
  );
  process.exit(1);
}

console.log("✓ Aankomstboodschap-check OK — overal dezelfde boodschap: binnen 1 uur ter plaatse.");
