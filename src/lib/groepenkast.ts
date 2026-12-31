import { z } from 'zod';
import { prices } from './pricing';
import { ratingLine } from '@/data/reviews';
import { appointmentPurposeFor, daypartLabels, formatPreferenceDate, planningPreferenceSchema, planningSummary } from './booking/planning';

export type GroupLocale = 'nl' | 'en';
export const groupPackages = [
  { id: 'single', price: prices.groepenkast1Phase, nl: '1-fase basis', en: 'Single-phase basic', circuits: '6–8' },
  { id: 'three', price: prices.groepenkast3Phase, nl: '3-fase basis', en: 'Three-phase basic', circuits: '9' },
  // Wordt niet meer aangeboden. Blijft voor lopende aanvragen, offertes en de catalogusversie.
  { id: 'extended', price: prices.groepenkast3PhaseExtended, nl: '3-fase uitgebreid', en: 'Three-phase extended', circuits: '10–12' },
] as const;
/** Wat de klant kan kiezen: meer dan 9 groepen gaat met extra groepen per stuk. */
export const groupPackagesShown = groupPackages.filter(p => p.id !== 'extended');
export const groupOptions = [
  { id: 'induction', price: prices.groepenkastInduction, nl: 'Kookgroep / inductie', en: 'Cooker circuit / induction' },
  { id: 'solar', price: prices.groepenkastSolar, nl: 'PV / zonnepanelen', en: 'PV / solar panels' },
  { id: 'rcbo', price: prices.groepenkastRcbo, nl: 'Aardlekautomaten (ALA)', en: 'RCBOs (combined protection)' },
  { id: 'socket', price: prices.groepenkastSocket, nl: 'DIN-rail stopcontact', en: 'DIN-rail socket' },
  { id: 'bell', price: prices.groepenkastBell, nl: 'Beltrafo', en: 'Doorbell transformer' },
  { id: 'surge', price: prices.groepenkastSurge, nl: 'Overspanningsbeveiliging', en: 'Surge protection' },
] as const;
export type PackageId = typeof groupPackages[number]['id'] | 'unknown';
export type OptionId = typeof groupOptions[number]['id'];
export const groupMoney = (value: number, lang: GroupLocale) => `€${value.toLocaleString(lang === 'nl' ? 'nl-NL' : 'en-GB')}`;
export const groupDisclaimer = {
  nl: 'Dit zijn all-in richtprijzen. De definitieve vaste prijs bevestigen we na foto- of schouwcontrole, vóór de start van het werk.',
  en: 'These are all-in guide prices. We confirm your final fixed price after a photo review or site inspection, before work starts.',
};
export const groupTrust = {
  nl: ['Inclusief montage en materiaal', 'Inclusief 21% btw', 'Oude kast netjes afgevoerd', 'Testen en labelen inbegrepen', 'A-merk componenten', 'Geen verrassingen: prijs akkoord voor start'],
  en: ['Installation and materials included', '21% VAT included', 'Old fuse box removed responsibly', 'Testing and labelling included', 'Leading-brand components', 'No surprises: price agreed before work starts'],
};
/** Prijs per extra groep, all-in. */
export const groupExtraGroupPrice = prices.groepenkastExtraGroup;
export const groupExtraGroupsMax = 12;
export function groupTotal(packageId: PackageId, optionIds: readonly OptionId[], extraGroups = 0) {
  const base = groupPackages.find(p => p.id === packageId)?.price ?? null;
  const groups = Math.min(groupExtraGroupsMax, Math.max(0, Math.trunc(extraGroups || 0)));
  const extras = groupOptions.filter(o => optionIds.includes(o.id)).reduce((sum, o) => sum + o.price, 0)
    + groups * groupExtraGroupPrice;
  return { base, extras, extraGroups: groups, total: base === null ? null : base + extras };
}
export const groupBookingSchema = z.object({
  packageId: z.enum(['single', 'three', 'extended', 'unknown']),
  optionIds: z.array(z.enum(['induction', 'solar', 'rcbo', 'socket', 'bell', 'surge'])).max(6).transform(ids => [...new Set(ids)]),
  photoReview: z.enum(['photo', 'survey', 'later']),
  postalCode: z.string().trim().regex(/^[1-9][0-9]{3}\s?[A-Za-z]{2}$/),
  houseNumber: z.string().trim().regex(/^\d{1,5}[\p{L}\d\s/-]{0,12}$/u),
  street: z.string().trim().min(2).max(120),
  city: z.string().trim().min(2).max(80),
  extraGroups: z.number().int().min(0).max(groupExtraGroupsMax).catch(0).default(0),
  customerNote: z.string().trim().max(1000).optional().default(''),
  planning: planningPreferenceSchema,
});
export type GroupBooking = z.infer<typeof groupBookingSchema>;
export function groupBookingMessage(booking: GroupBooking, lang: GroupLocale) {
  const selected = groupPackages.find(p => p.id === booking.packageId);
  const totals = groupTotal(booking.packageId, booking.optionIds, booking.extraGroups);
  const en = lang === 'en';
  const purpose = appointmentPurposeFor(booking.photoReview);
  return [
    `${en ? 'Package' : 'Pakket'}: ${selected ? `${selected[lang]}, ${selected.circuits} ${en ? 'circuits' : 'groepen'} — ${groupMoney(selected.price, lang)}` : (en ? 'Not sure — please check my photo / installation' : 'Ik weet het niet — check mijn foto / installatie')}`,
    ...(booking.extraGroups > 0
      ? [`${en ? 'Extra circuits' : 'Extra groepen'}: ${booking.extraGroups} × ${groupMoney(groupExtraGroupPrice, lang)} = +${groupMoney(booking.extraGroups * groupExtraGroupPrice, lang)} all-in`]
      : []),
    ...groupOptions.filter(o => booking.optionIds.includes(o.id)).map(o => `${o[lang]}: +${groupMoney(o.price, lang)} all-in`),
    `${en ? 'Total guide price' : 'Totale richtprijs'}: ${totals.total === null ? (en ? `package to be confirmed; selected options ${groupMoney(totals.extras, lang)}` : `pakket nog te bepalen; gekozen opties ${groupMoney(totals.extras, lang)}`) : groupMoney(totals.total, lang)} (${en ? 'incl. 21% VAT' : 'incl. 21% btw'})`,
    `${en ? 'Price check' : 'Prijscontrole'}: ${booking.photoReview === 'photo' ? (en ? 'photo review' : 'fotocontrole') : booking.photoReview === 'later' ? (en ? 'photo follows via WhatsApp' : 'foto volgt later via WhatsApp') : (en ? 'site inspection requested' : 'schouw aangevraagd')}`,
    groupDisclaimer[lang],
    `${en ? 'Address' : 'Adres'}: ${booking.street} ${booking.houseNumber}, ${booking.postalCode.toUpperCase()}, ${booking.city}`,
    planningSummary(booking.planning, purpose, lang),
    ...(booking.customerNote ? [`${en ? 'Extra information from the customer' : 'Extra informatie van de klant'}: ${booking.customerNote}`] : []),
  ].join('\n');
}
export function groupFaqs(lang: GroupLocale) {
  const en = lang === 'en';
  return en ? [
    { q: 'What does fuse box replacement in Amsterdam cost?', a: `All-in packages from ${groupMoney(prices.groepenkastFrom, lang)}: single-phase basic, 6–8 circuits ${groupMoney(prices.groepenkast1Phase, lang)}; three-phase basic, 9 circuits ${groupMoney(prices.groepenkast3Phase, lang)}. An extra circuit costs from ${groupMoney(prices.groepenkastExtraGroup, lang)} each, depending on the type. Materials, installation and 21% VAT included. ${groupDisclaimer.en}` },
    { q: 'What does a new meter cupboard cost?', a: `People who ask for a new “meterkast” (meter cupboard) usually mean a new fuse box: the board with circuit breakers and RCD protection inside the cupboard. We replace that from ${groupMoney(prices.groepenkast1Phase, lang)} all-in (single-phase basic, 6–8 circuits). A three-phase box with 9 circuits costs ${groupMoney(prices.groepenkast3Phase, lang)} and each extra circuit from ${groupMoney(prices.groepenkastExtraGroup, lang)}, including materials, installation and 21% VAT. The meter and main supply belong to the grid operator; work on those is not in our price. ${groupDisclaimer.en}` },
    { q: 'What is included in each package?', a: `${groupTrust.en.join('. ')}. We install to NEN 1010. You receive 12 months’ workmanship warranty and 2 years’ manufacturer warranty on materials.` },
    { q: 'Which package is right for my home?', a: 'The right package depends on your existing supply, circuit count and planned appliances. Not sure? Choose “I’m not sure, check my photo.” We review your installation before confirming the package and price.' },
    { q: 'Can you include induction cooking and solar panels?', a: 'Yes. Select the options in your price calculation. We check compatibility, circuit protection and any additional wiring during the photo review or site inspection. Any work outside the package is quoted and agreed before we start.' },
    { q: 'Is upgrading the grid connection included?', a: 'No. A three-phase fuse box is not the same as a three-phase grid connection. If your supply needs upgrading, your grid operator handles that separately and charges its own fees.' },
    { q: 'How do I take a photo safely?', a: 'Upload a photo of your fuse box with the cupboard door open. Do not unscrew the protective cover, remove seals or touch wiring. If a photo is not possible, request a site inspection.' },
    { q: 'How quickly do you check my photo?', a: 'We reply within 15 minutes. The final price and installation time are confirmed personally.' },
    { q: 'How long does replacement take?', a: 'We set aside half a day for a standard replacement. Your power is off for two hours at most. We agree the time with you, remove the old box, install the new one and test and label all circuits.' },
    { q: 'Do you replace old wire-fuse boxes in Amsterdam?', a: 'Yes, including homes in Centrum, West, Zuid, Oost, Noord, De Pijp and IJburg, and the surrounding area. We check the wiring, earthing and available space before confirming the fixed price.' },
    { q: 'Can you prepare the board for an EV charger?', a: `Yes. An EV charger needs its own circuit; we add it to your new fuse box or reserve space for it, so the board does not need opening twice.` },
    { q: 'What does a site inspection cost?', a: `A site inspection costs ${groupMoney(prices.groepenkastSurvey, 'en')} all-in, incl. VAT, and is fully deducted once you accept the fixed price. You only pay this when we make a special trip. If we are already working in your home, we look at other work for free. A photo review is free; we reply within 15 minutes.` },
    { q: 'What is the difference between a meter cupboard and a fuse box?', a: 'The meter cupboard is the space holding your meter and main supply, owned by the grid operator. The fuse box is the board with circuit breakers and RCD protection inside it — that is what we replace.' },
    { q: 'I rent my home or live in a building with a VvE. Can I request this?', a: 'Yes, but check permission first. Tenants need written approval from the landlord or housing association, because the fuse box is part of the property. In an apartment with a VvE (owners’ association), the fuse box inside your own home is usually private, while the communal installation belongs to the association. The cable up to your electricity meter, including the rising main, belongs to the grid operator. Cables after the meter belong to the owner, landlord or VvE. We replace the private board; anything in the communal installation needs the VvE’s approval first.' },
  ] : [
    { q: 'Wat kost een groepenkast vervangen in Amsterdam?', a: `All-in pakketten vanaf ${groupMoney(prices.groepenkastFrom, lang)}: 1-fase basis, 6–8 groepen ${groupMoney(prices.groepenkast1Phase, lang)}; 3-fase basis, 9 groepen ${groupMoney(prices.groepenkast3Phase, lang)}. Een extra groep kost vanaf ${groupMoney(prices.groepenkastExtraGroup, lang)} per stuk, afhankelijk van het type. Inclusief materiaal, montage en 21% btw. ${groupDisclaimer.nl}` },
    { q: 'Wat kost een nieuwe meterkast?', a: `Met een nieuwe meterkast wordt meestal een nieuwe groepenkast bedoeld: de kast met installatieautomaten en aardlekbeveiliging in je meterkast. Die vervangen wij all-in vanaf ${groupMoney(prices.groepenkast1Phase, lang)} (1-fase basis, 6–8 groepen). Een 3-fase kast met 9 groepen kost ${groupMoney(prices.groepenkast3Phase, lang)} en elke extra groep vanaf ${groupMoney(prices.groepenkastExtraGroup, lang)}, inclusief materiaal, montage en 21% btw. De meter en de hoofdaansluiting zijn van de netbeheerder; werk daaraan valt buiten onze prijs. ${groupDisclaimer.nl}` },
    { q: 'Wat zit er in ieder pakket?', a: `${groupTrust.nl.join('. ')}. We installeren volgens NEN 1010. Je krijgt 12 maanden garantie op het werk en 2 jaar fabrieksgarantie op materialen.` },
    { q: 'Welk pakket past bij mijn woning?', a: 'Dat hangt af van je huidige aansluiting, het aantal groepen en de apparaten die je wilt aansluiten. Twijfel je? Kies “Ik weet het niet, check mijn foto.” We beoordelen je installatie voordat we het pakket en de prijs bevestigen.' },
    { q: 'Kunnen inductie en zonnepanelen direct mee?', a: 'Ja. Kies de opties in je prijsberekening. Bij de foto- of schouwcontrole controleren we de combinatie, beveiliging en eventueel benodigde bekabeling. Werk buiten het pakket bespreken en prijzen we vóór de start.' },
    { q: 'Is verzwaring van de netaansluiting inbegrepen?', a: 'Nee. Een 3-fase groepenkast is niet hetzelfde als een 3-fase netaansluiting. Een eventuele verzwaring van je hoofdaansluiting regelt de netbeheerder apart, met eigen kosten.' },
    { q: 'Hoe maak ik veilig een foto?', a: 'Maak een foto met de deur van de meterkast open. Schroef de beschermkap niet los, verwijder geen zegels en raak geen bedrading aan. Lukt een foto niet? Vraag dan een schouw aan.' },
    { q: 'Hoe snel controleren jullie mijn foto?', a: 'Reactie binnen 15 minuten. De definitieve prijs en het installatiemoment bevestigen we persoonlijk.' },
    { q: 'Hoe lang duurt het vervangen?', a: 'Voor een standaard vervanging trekken we een halve dag uit. De stroom is er hooguit twee uur af. We stemmen af wanneer dat is, voeren de oude kast af, plaatsen de nieuwe kast en testen en labelen alle groepen.' },
    { q: 'Vervangen jullie ook oude stoppenkasten in Amsterdam?', a: 'Ja, onder meer in Centrum, West, Zuid, Oost, Noord, De Pijp en IJburg en in de omgeving. We controleren bedrading, aarding en beschikbare ruimte voordat we je vaste prijs bevestigen.' },
    { q: 'Kunnen jullie de kast voorbereiden op een laadpaal?', a: `Ja. Een laadpaal vraagt een eigen groep; die nemen we mee in je nieuwe kast of we houden er plek voor vrij, zodat de kast niet twee keer open hoeft.` },
    { q: 'Wat kost een schouw?', a: `Een schouw ter plaatse kost ${groupMoney(prices.groepenkastSurvey, 'nl')} all-in, incl. btw, en wordt volledig verrekend zodra je akkoord geeft op de vaste prijs. Je betaalt dit alleen als we er speciaal voor langskomen. Zijn we al bij je aan het werk, dan kijken we gratis mee naar ander werk. Een fotocontrole is gratis. Reactie binnen 15 minuten.` },
    { q: 'Wat is het verschil tussen een meterkast en een groepenkast?', a: 'De meterkast is de ruimte met je meter en hoofdaansluiting, eigendom van de netbeheerder. De groepenkast is de kast met installatieautomaten en aardlekbeveiliging daarin — die vervangen wij.' },
    { q: 'Ik huur mijn woning of woon in een VvE. Kan ik dit aanvragen?', a: 'Ja, maar regel eerst toestemming. Huurders hebben schriftelijke toestemming van de verhuurder of woningcorporatie nodig, omdat de groepenkast bij de woning hoort. Woon je in een appartement met een VvE, dan is de groepenkast in je eigen woning meestal privé, terwijl de gezamenlijke installatie van de VvE is. De kabel tot aan je elektrameter, ook de stijgleiding, is van de netbeheerder. Kabels na de meter zijn van de eigenaar, verhuurder of VvE. Wij vervangen de privékast; werk aan de gezamenlijke installatie vraagt eerst akkoord van de VvE.' },
  ];
}

// ---------------------------------------------------------------------------
// Conversie- + SEO/AI-content voor /groepenkast-amsterdam (NL) en /en-gb/...
// ---------------------------------------------------------------------------

/** Schouwtarief — volledig verrekend bij akkoord op de offerte. */
export const groupSurveyFee = prices.groepenkastSurvey;

export const groupChips = {
  nl: [ratingLine('nl'), 'Volgens NEN 1010', 'Eigen monteurs', 'Amsterdam en omgeving', 'Vaste prijs voor start'],
  en: [ratingLine('en'), 'Installed according to NEN 1010', 'Our own engineers', 'Amsterdam and surrounding area', 'Fixed price before we start'],
};

/** Tekst bij de keuze "ik stuur de foto later via WhatsApp". */
export const groupPhotoLater = {
  nl: { choice: 'Ik stuur de foto later via WhatsApp', summary: 'Vaste prijs volgt zodra we je foto hebben ontvangen.' },
  en: { choice: 'I’ll send the photo later via WhatsApp', summary: 'Your fixed price follows as soon as we receive your photo.' },
};

/** Kort, citeerbaar antwoord direct onder de hero (AI-vindbaarheid). */
export const groupShortAnswer = {
  nl: `Kort antwoord: een groepenkast vervangen in Amsterdam kost bij VoltFix vanaf ${groupMoney(prices.groepenkast1Phase, 'nl')}. Een 3-fase kast met 9 groepen start vanaf ${groupMoney(prices.groepenkast3Phase, 'nl')}. Een extra groep kost vanaf ${groupMoney(prices.groepenkastExtraGroup, 'nl')} per stuk. Dit zijn all-in richtprijzen incl. montage, materiaal en 21% btw. De definitieve vaste prijs bevestigen we na foto- of schouwcontrole.`,
  en: `Short answer: replacing a fuse box in Amsterdam costs from ${groupMoney(prices.groepenkast1Phase, 'en')} at VoltFix. A three-phase box with 9 circuits starts from ${groupMoney(prices.groepenkast3Phase, 'en')}. An extra circuit costs from ${groupMoney(prices.groepenkastExtraGroup, 'en')} each. These are all-in guide prices including installation, materials and 21% VAT. We confirm the final fixed price after a photo review or site inspection.`,
};

export const groupSurveyNote = {
  nl: `Liever zekerheid vooraf? Plan een schouw van ${groupMoney(groupSurveyFee, 'nl')} incl. btw — volledig verrekend zodra je akkoord geeft op de vaste prijs.`,
  en: `Prefer certainty up front? Book a site inspection for ${groupMoney(groupSurveyFee, 'en')} incl. VAT — fully deducted once you accept the fixed price.`,
};

export type GroupSection = { id: string; q: string; short: string; body: string[]; links?: { href: string; label: string }[] };

/** Lange informatieve SEO-secties: vraagkop, kort antwoord, daarna uitleg. */
export function groupSections(lang: GroupLocale): GroupSection[] {
  return lang === 'en' ? [
    { id: 'stoppenkast', q: 'Replacing an old wire-fuse box (stoppenkast)?', short: 'Yes — an old wire-fuse board is replaced with a modern consumer unit from €695 all-in.', body: ['Homes in Amsterdam built before roughly 1975 often still have ceramic screw fuses, no RCD protection and too few circuits for today’s appliances. We replace the whole board, check the earthing and the existing wiring, and label every circuit.', 'If the wiring or earthing turns out to be unsafe, we tell you before we start and price that work separately — never as a surprise on the invoice.'], links: [{ href: '/en-gb/replace-or-extend-old-fuse-box', label: 'Old fuse box: replace or extend?' }] },
    { id: 'meterkast', q: 'Meter cupboard or fuse box — what is the difference?', short: 'The meter cupboard is the space; the fuse box is the board with your circuit protection inside it.', body: ['Your grid operator owns the meter and the main supply. VoltFix works on the fuse box: circuit breakers, RCDs or RCBOs, wiring inside the board, testing and labelling. Space in the cupboard determines how many circuits fit, which is why a photo of the open cupboard tells us so much.'] },
    { id: 'fase', q: 'Single-phase or three-phase — which do I need?', short: 'Single-phase suits most flats; three-phase is for homes with heavier loads or an existing three-phase supply.', body: ['A three-phase board only makes sense when your grid connection already supplies three phases, or when the grid operator upgrades it. Induction cooking, a heat pump, solar panels and an EV charger together often justify a three-phase box with extra circuits.', 'Upgrading the grid connection itself is arranged and invoiced by your grid operator, separately from our package.'], links: [{ href: '/en-gb/three-phase-connection-amsterdam', label: 'Three-phase connection in Amsterdam' }] },
    { id: 'inductie', q: 'Can induction cooking or a Perilex socket be included?', short: 'Yes — a cooker circuit for induction or Perilex is +€149 all-in.', body: ['Induction hobs need their own protected circuit. We fit it while the board is open, which is cheaper than a separate visit later.'], links: [{ href: '/en-gb/perilex-amsterdam', label: 'Perilex socket Amsterdam' }] },
    { id: 'zonnepanelen', q: 'Do solar panels need their own circuit?', short: 'Yes — a dedicated PV circuit for the inverter is +€129 all-in.', body: ['A separate circuit for the inverter keeps your solar installation compliant and makes fault-finding straightforward. We check the cable route and the available space during the photo review.'] },
    { id: 'laadpaal', q: 'Preparing for an EV charger?', short: 'An EV charger needs a dedicated circuit; we add it to your new box or reserve space for it.', body: ['If a charge point is planned, plan the board around it. We reserve capacity and circuits so the charger can be added without opening the board twice.'], links: [{ href: '/en-gb/ev-charger-installation-amsterdam', label: 'EV charger installation Amsterdam' }] },
    { id: 'extra-groepen', q: 'How many circuits do I need?', short: 'Most Amsterdam flats need 6–8 circuits; larger homes with heavy appliances need 10–12.', body: ['Kitchen, washing machine, bathroom, cooker and lighting each deserve their own protection. If you are unsure, choose “I’m not sure, check my photo” and we advise on the circuit count before quoting.'] },
    { id: 'werkwijze', q: 'How does the work go?', short: 'Photo or inspection, fixed price, appointment, replacement, testing and labelling — usually within half a day.', body: ['We agree in advance how long the power will be off. Afterwards you receive a tested, labelled board, the old one removed, an invoice and your warranty.'] },
    { id: 'garantie', q: 'What warranty and safety standards apply?', short: '12 months on our workmanship, 2 years manufacturer warranty on materials, all work to NEN 1010.', body: ['We use leading-brand components and test every circuit after installation.'] },
    { id: 'wijken', q: 'Which areas do you cover?', short: 'All Amsterdam districts plus Amstelveen, Diemen and the surrounding area.', body: ['Centrum, West, Zuid, Oost, Noord, De Pijp and IJburg included.'], links: [{ href: '/en-gb/electrician-amsterdam-centre', label: 'Electrician Amsterdam Centre' }, { href: '/en-gb/electrician-amsterdam-west', label: 'Electrician Amsterdam West' }, { href: '/en-gb/electrician-amsterdam-zuid', label: 'Electrician Amsterdam Zuid' }, { href: '/en-gb/electrician-amstelveen', label: 'Electrician Amstelveen' }] },
  ] : [
    { id: 'stoppenkast', q: 'Oude stoppenkast vervangen — kan dat?', short: `Ja — een oude stoppenkast vervangen we door een moderne groepenkast vanaf ${groupMoney(prices.groepenkast1Phase, 'nl')} all-in.`, body: ['Woningen in Amsterdam van vóór ongeveer 1975 hebben vaak nog keramische stoppen, geen aardlekbeveiliging en te weinig groepen voor het huidige gebruik. We vervangen de hele kast, controleren de aarding en de bestaande bedrading en labelen alle groepen.', 'Blijkt de bedrading of aarding onveilig? Dan hoor je dat vóór de start en prijzen we dat apart — nooit als verrassing op de factuur.'], links: [{ href: '/oude-groepenkast-vervangen-of-uitbreiden', label: 'Oude groepenkast: vervangen of uitbreiden?' }] },
    { id: 'meterkast', q: 'Meterkast of groepenkast — wat is het verschil?', short: 'De meterkast is de ruimte, de groepenkast is de kast met je groepen en beveiligingen daarin.', body: ['De meter en de hoofdaansluiting zijn van de netbeheerder. VoltFix werkt aan de groepenkast: installatieautomaten, aardlekschakelaars of aardlekautomaten, de bedrading in de kast, testen en labelen. De ruimte in de meterkast bepaalt hoeveel groepen erin passen — daarom zegt een foto van de geopende meterkast zoveel.'] },
    { id: 'fase', q: '1-fase of 3-fase — wat heb ik nodig?', short: '1-fase past bij de meeste appartementen; 3-fase bij woningen met krachtstroom of zware belasting.', body: ['Een 3-fase groepenkast heeft alleen zin als je aansluiting al drie fasen levert, of als de netbeheerder verzwaart. Inductie, warmtepomp, zonnepanelen en een laadpaal samen rechtvaardigen vaak een 3-fase kast met extra groepen.', 'De verzwaring van de netaansluiting zelf regelt en factureert de netbeheerder apart van ons pakket.'], links: [{ href: '/3-fase-aansluiting-amsterdam', label: '3-fase aansluiting in Amsterdam' }] },
    { id: 'inductie', q: 'Kan een kookgroep voor inductie of perilex mee?', short: `Ja — een kookgroep voor inductie of perilex is +${groupMoney(prices.groepenkastInduction, 'nl')} all-in.`, body: ['Inductie vraagt een eigen beveiligde groep. Die leggen we aan terwijl de kast toch open is, wat goedkoper is dan een los bezoek later.'], links: [{ href: '/perilex-amsterdam', label: 'Perilex aansluiten Amsterdam' }] },
    { id: 'zonnepanelen', q: 'Hebben zonnepanelen een eigen groep nodig?', short: `Ja — een aparte PV-groep voor de omvormer is +${groupMoney(prices.groepenkastSolar, 'nl')} all-in.`, body: ['Een eigen groep voor de omvormer houdt je zonne-installatie conform en maakt storingzoeken eenvoudig. Bij de fotocontrole kijken we naar de kabelroute en de beschikbare ruimte.'] },
    { id: 'laadpaal', q: 'Groepenkast voorbereiden op een laadpaal?', short: 'Een laadpaal vraagt een eigen groep; die nemen we mee in je nieuwe kast of we houden er plek voor vrij.', body: ['Staat een laadpaal op de planning, richt de kast daar dan meteen op in. We reserveren capaciteit en groepen zodat de laadpaal later kan worden aangesloten zonder de kast twee keer open te maken.'], links: [{ href: '/laadpaal-amsterdam', label: 'Laadpaal installeren Amsterdam' }] },
    { id: 'extra-groepen', q: 'Hoeveel groepen heb ik nodig?', short: 'De meeste Amsterdamse appartementen hebben 6–8 groepen nodig, grotere woningen met zware apparatuur 10–12.', body: ['Keuken, wasmachine, badkamer, kookgroep en verlichting verdienen elk een eigen beveiliging. Twijfel je? Kies “Ik weet het niet, check mijn foto” — dan adviseren we het aantal groepen vóór de prijs.'] },
    { id: 'werkwijze', q: 'Hoe verloopt het werk?', short: 'Foto of schouw, vaste prijs, afspraak, vervanging, testen en labelen — meestal binnen een halve dag.', body: ['We spreken vooraf af hoe lang de stroom uit is. Daarna heb je een geteste, gelabelde kast, is de oude afgevoerd en ontvang je factuur en garantie.'] },
    { id: 'garantie', q: 'Welke garantie en veiligheidsnormen gelden?', short: '12 maanden garantie op ons werk, 2 jaar fabrieksgarantie op materialen, alles volgens NEN 1010.', body: ['We werken met A-merk componenten en meten na installatie elke groep door.'] },
    { id: 'wijken', q: 'In welke wijken werken jullie?', short: 'Alle Amsterdamse stadsdelen plus Amstelveen, Diemen en omgeving.', body: ['Centrum, West, Zuid, Oost, Noord, De Pijp en IJburg inbegrepen.'], links: [{ href: '/elektricien-amsterdam-centrum', label: 'Elektricien Amsterdam Centrum' }, { href: '/elektricien-amsterdam-west', label: 'Elektricien Amsterdam West' }, { href: '/elektricien-amsterdam-zuid', label: 'Elektricien Amsterdam Zuid' }, { href: '/elektricien-amstelveen', label: 'Elektricien Amstelveen' }] },
  ];
}

/** Contextuele knopteksten per stap in de bookingflow. */
export const groupStepCta = {
  nl: ['Verder naar opties', 'Verder naar foto', 'Verder naar adres', 'Verder naar gegevens', 'Naar overzicht', 'Aanvraag afronden'],
  en: ['Continue to options', 'Continue to photo', 'Continue to address', 'Continue to your details', 'Go to summary', 'Complete request'],
};


/* -------------------------------------------------------------------------- */
/* Gestructureerde aanvraag                                                    */
/* -------------------------------------------------------------------------- */

/**
 * De keuzes van de klant als losse velden in plaats van één lap tekst.
 * De monteur ziet zo in één oogopslag pakket, opties, richtprijs en voorkeur;
 * de vrije toelichting van de klant blijft daar apart van staan.
 */
export type GroupBookingFields = {
  quoteKind: 'package' | 'photo' | 'survey';
  packageName: string | null;
  basePriceCents: number | null;
  options: Array<{ label: string; priceCents: number }>;
  totalPriceCents: number | null;
  /** Korte voorkeurregel, bv. 'in overleg' of 'donderdag 24 september, ochtend'. */
  installPreference: string;
  customerNote: string | null;
};

/** Korte installatievoorkeur zonder de klantcommunicatie eromheen. */
export function shortPlanningPreference(planning: GroupBooking['planning'], lang: GroupLocale): string {
  const en = lang === 'en';
  if (planning.kind === 'asap') return en ? 'as soon as possible' : 'zo snel mogelijk';
  if (planning.kind === 'specific_date' && planning.date) {
    const daypart = planning.daypart && planning.daypart !== 'any'
      ? `, ${daypartLabels[lang][planning.daypart].toLowerCase()}`
      : '';
    return `${formatPreferenceDate(planning.date, lang)}${daypart}`;
  }
  return en ? 'to be arranged' : 'in overleg';
}

export function groupBookingFields(booking: GroupBooking, lang: GroupLocale): GroupBookingFields {
  const en = lang === 'en';
  const selected = groupPackages.find(p => p.id === booking.packageId) ?? null;
  const totals = groupTotal(booking.packageId, booking.optionIds, booking.extraGroups);
  const options: Array<{ label: string; priceCents: number }> = groupOptions
    .filter(o => booking.optionIds.includes(o.id))
    .map(o => ({ label: o[lang], priceCents: Math.round(o.price * 100) }));
  if (totals.extraGroups > 0) {
    options.push({
      label: `${en ? 'Extra circuits' : 'Extra groepen'} (${totals.extraGroups})`,
      priceCents: Math.round(totals.extraGroups * groupExtraGroupPrice * 100),
    });
  }
  return {
    quoteKind: booking.photoReview === 'survey' ? 'survey' : selected ? 'package' : 'photo',
    packageName: selected ? `${selected[lang]}, ${selected.circuits} ${en ? 'circuits' : 'groepen'}` : null,
    basePriceCents: selected ? Math.round(selected.price * 100) : null,
    options,
    totalPriceCents: totals.total === null ? null : Math.round(totals.total * 100),
    installPreference: shortPlanningPreference(booking.planning, lang),
    customerNote: booking.customerNote?.trim() ? booking.customerNote.trim() : null,
  };
}
