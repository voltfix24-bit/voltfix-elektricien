import { useEffect, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowRight, Camera, Check, ExternalLink, Phone, ShieldCheck, Star } from 'lucide-react';

import heroImg560 from '@/assets/voltfix-perilex-stekker-amsterdam-560.webp.asset.json';
import heroImg1120 from '@/assets/voltfix-perilex-stekker-amsterdam-1120.webp.asset.json';
import { Button } from '@/components/ui/button';
import { PerilexBooking } from '@/components/perilex-booking';
import { ServiceFaq } from '@/components/service-faq';
import { WhatsAppIcon } from '@/components/icons/whatsapp-icon';
import { NeighborhoodLinks } from '@/components/neighborhood-links';
import { RelatedServices } from '@/components/related-services';
import { business, telHref, whatsappHref } from '@/lib/business';
import { ratingLine } from '@/data/reviews';
import { useTrackConversion, useTrackSocialClick } from '@/lib/analytics';
import { isBookingServiceActive } from '@/lib/booking/activation';
import { trackBooking } from '@/lib/booking/analytics';
import { setBookingActive } from '@/lib/booking-active';
import { onPerilexBookingRequest, setPerilexStickyVisible } from '@/lib/perilex-sticky';
import {
  ctaLabel,
  perilexAmount,
  perilexAvailabilityLine,
  perilexCta,
  perilexConsumerAmount,
  perilexFaqs,
  perilexHeroConditionLine,
  perilexPriorityLine,
  perilexRequestNote,
  perilexSituations,
  perilexStandardScope,
  perilexSteps,
  type PerilexCtaId,
} from '@/lib/perilex-content';
import { perilexDeductibleNote } from '@/lib/booking/perilex-routing';
import type { GroupLocale } from '@/lib/groepenkast';

/** Stappenplan (NL en EN): zichtbare tekst, bewust zonder meetinstructie onder spanning. */
const perilexConnectStepsNl: ReadonlyArray<readonly [string, string]> = [
  ['Laat de aansluiting (2- of 3-fase) vaststellen door een vakman', 'Een elektricien bepaalt hoe de wandcontactdoos is bedraad en of kabel, groep en beveiliging bij je apparaat passen.'],
  ['Spanning eraf', 'Schakel de juiste groep in de meterkast uit en controleer met de spanningstester dat er geen spanning meer op de aansluiting staat.'],
  ['Kabel voorbereiden', 'Strip de buitenmantel en losse aders op de juiste lengte. Houd de aardader (geel-groen) iets langer dan de fasen en de nul.'],
  ['Aders op kleurcode aansluiten', 'Sluit elke ader aan op de gemarkeerde klem in de Perilex-stekker. Volg de labels op de stekker; geen blank koper buiten de klem.'],
  ['Trekontlasting vastzetten', 'Zet de kabelklem stevig vast op de buitenmantel \u2014 nooit op losse aders \u2014 zodat de aansluiting bij trekken niet loskomt.'],
  ['Bruggen op het apparaat instellen', 'Stel de bruggen op het aansluitblok van het apparaat in volgens het fabrikantschema voor 1-, 2- of 3-fase, passend bij de configuratie die de vakman heeft vastgesteld.'],
  ['Sluiten en controleren', 'Schroef de stekker dicht, controleer of alle schroeven vastzitten en niets klemt. Schakel daarna pas de groep weer in en test de werking.'],
];

/** Engelse versie van hetzelfde stappenplan; houd beide gelijk. */
const perilexConnectStepsEn: ReadonlyArray<readonly [string, string]> = [
  ['Have an electrician check the connection (two-phase or three-phase)', 'An electrician checks how the socket is wired and whether the cable, circuit and protection suit your appliance.'],
  ['Power off', 'Switch off the right circuit in the fuse box and use a voltage tester to check that the connection is no longer live.'],
  ['Prepare the cable', 'Strip the outer sheath and the separate wires to the right length. Keep the earth wire (yellow-green) slightly longer than the live wires and neutral.'],
  ['Connect the wires by colour', 'Connect each wire to the marked terminal in the Perilex plug. Follow the labels on the plug; no bare copper outside the terminal.'],
  ['Secure the strain relief', 'Fix the cable clamp firmly on the outer sheath, never on the separate wires, so the connection does not come loose when pulled.'],
  ['Set the links on the appliance', 'Set the links on the terminal block of the appliance for one, two or three phases. Follow the manufacturer\u2019s diagram and the configuration the electrician found.'],
  ['Close and check', 'Screw the plug shut and check that all screws are tight and nothing is pinched. Only then switch the circuit back on and test the appliance.'],
];

/**
 * Publieke Perilexpagina (NL/EN) \u2014 fase 6.
 *
 * Alle bedragen komen uit `perilexCatalog` via `perilex-content.ts`. De pagina
 * toont ze incl. btw (consumentenweergave) met het nettobedrag klein erbij;
 * catalogus, aanvraag en events blijven netto. Iedere CTA opent de centrale booking-engine met alleen de
 * werkelijk gekozen intentie. Zolang de dienst niet is geactiveerd, valt de
 * pagina terug op bellen/WhatsApp \u2014 de pagina zelf blijft indexeerbaar.
 */
export function PerilexPage({ lang }: { lang: GroupLocale }) {
  const en = lang === 'en';
  const path = en ? '/en-gb/perilex-amsterdam' : '/perilex-amsterdam';
  // Online aanvragen blijft uit tot de dienst officieel wordt geactiveerd.
  // In de lokale ontwikkelomgeving is de flow wel te testen; de server weigert
  // een aanvraag hoe dan ook via dezelfde activatiecontrole.
  const canBook = isBookingServiceActive('perilex') || import.meta.env.DEV;
  const trackSocial = useTrackSocialClick();
  const track = useTrackConversion();

  const [open, setOpen] = useState(false);
  const [request, setRequest] = useState<{ answers: Record<string, unknown>; nonce: number } | null>(null);
  const heroCta = useRef<HTMLDivElement>(null);
  const nonce = useRef(0);

  useEffect(() => () => { setBookingActive(false); setPerilexStickyVisible(false); }, []);
  useEffect(() => {
    const node = heroCta.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(entries => {
      setPerilexStickyVisible(!entries[0]?.isIntersecting);
    }, { rootMargin: '-72px 0px 0px 0px' });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  // De mobiele sticky knop vraagt dezelfde primaire actie aan als de hero.
  useEffect(() => onPerilexBookingRequest(() => start('hero_primary', false)), []);
  useEffect(() => {
    if (typeof window === 'undefined' || window.location.hash !== '#perilex-aanvraag') return;
    // Openen via een link met anker is geen klik op deze pagina: geen request_quote.
    start('hero_primary', false);
  }, []);

  function start(id: PerilexCtaId, countClick = true) {
    const cta = perilexCta(id);
    // Zelfde klikmeting als de groepenkastpagina. De vaste mobiele knop meldt
    // zijn klik zelf al en roept start() daarom aan zonder telling.
    if (countClick) track('quote', `perilex-${cta.position}`);
    trackBooking('cta_clicked', {
      service: 'perilex',
      sourcePage: path,
      status: cta.priceStatus,
      priceStatus: cta.priceStatus,
      priceRuleId: cta.priceRuleId,
      stepId: cta.position,
      answers: Object.fromEntries(Object.entries(cta.answers).map(([key, value]) => [key, (value as string) ?? null])),
    });
    if (!canBook) {
      document.getElementById('aanvragen')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    nonce.current += 1;
    setRequest({
      answers: id === "hero_primary" ? { intent: "connect_existing" } : cta.answers,
      nonce: nonce.current,
    });
    setOpen(true);
    setBookingActive(true, { initialService: 'perilex', initialIntent: cta.priceRuleId === 'site_survey' ? 'survey' : 'price', sourcePage: path });
  }
  function close() { setOpen(false); setBookingActive(false); }

  const waMessage = en
    ? 'Hi VoltFix, I would like to have a Perilex connection / hob connected in Amsterdam.'
    : 'Hallo VoltFix, ik wil een Perilex-aansluiting / kookplaat laten aansluiten in Amsterdam.';
  const wa = whatsappHref(waMessage, { campaign: path, content: 'perilex-page', term: lang });
  const l = en ? 'en' : 'nl';
  const standard = perilexConsumerAmount('existing_connection_standard', lang);
  const priority = perilexConsumerAmount('existing_connection_priority_24h', lang);
  const survey = perilexConsumerAmount('site_survey', lang);
  const standardNet = perilexAmount('existing_connection_standard', lang);
  const priorityNet = perilexAmount('existing_connection_priority_24h', lang);
  const surveyNet = perilexAmount('site_survey', lang);
  const primarySituations = perilexSituations.filter(situation => situation.primary);
  const otherSituations = perilexSituations.filter(situation => !situation.primary);

  // Consumentenprijs groot, nettobedrag klein en benoemd ernaast.
  const Price = ({ amount, net, size = 'text-2xl' }: { amount: string; net: string; size?: string }) =>
    <p className="mt-2 flex flex-wrap items-baseline gap-x-2 tabular-nums">
      <span className={`${size} font-bold`}>{amount}</span>
      <span className="text-sm text-muted-foreground">({net})</span>
    </p>;

  const PrimaryCta = ({ id, className = '' }: { id: PerilexCtaId; className?: string }) =>
    <Button variant="cta" size="xl" onClick={() => start(id)} className={`h-auto min-h-12 whitespace-normal px-5 py-3 ${className}`}>
      {ctaLabel(id, lang)}<ArrowRight aria-hidden />
    </Button>;

  return <div className="bg-background text-foreground [overflow-wrap:anywhere]">
    {/* HERO \u2014 ongekaderd, tekst en beeld binnen dezelfde contentbreedte */}
    <section className="border-b border-border">
      <div className="mx-auto max-w-5xl px-4 pb-10 pt-8 sm:pt-12">
        <p className="flex items-center gap-2 text-sm font-semibold text-primary">
          <ShieldCheck className="size-4" aria-hidden />VoltFix · {en ? 'Amsterdam and surrounding area' : 'Amsterdam en omgeving'}
        </p>
        <h1 className="mt-3 text-[1.625rem] font-bold leading-tight sm:text-4xl lg:text-5xl">
          {en ? 'Perilex connection in Amsterdam: cost and request' : 'Perilex aansluiten in Amsterdam: kosten en aanvraag'}
        </h1>

        <div className="mt-4 max-w-2xl border-l-2 border-primary pl-4">
          <p className="text-sm font-semibold">{en ? 'Standard job, fixed rate' : 'Standaardklus, vast tarief'}</p>
          <Price amount={standard} net={standardNet} size="text-3xl" />
          <p className="mt-1 text-base text-muted-foreground">{perilexHeroConditionLine[l]}</p>
          <p className="mt-1 text-sm font-medium text-muted-foreground">{perilexStandardScope[l]}</p>
        </div>

        <div ref={heroCta} className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <PrimaryCta id="hero_primary" />
          <Button variant="outline" size="xl" onClick={() => start('hero_assess')} className="h-auto min-h-12 whitespace-normal py-3 pl-5 pr-16 sm:px-5">
            <Camera aria-hidden />{ctaLabel('hero_assess', lang)}
          </Button>
        </div>
        <p className="mt-3 max-w-2xl text-sm text-muted-foreground">{perilexRequestNote[l]}</p>

        <p className="mt-5 max-w-2xl text-base leading-relaxed sm:text-lg">
          {en
            ? 'Help with connecting a hob, cooker or oven, and with preparing a connection point for induction cooking.'
            : 'Hulp bij het aansluiten van een kookplaat, fornuis of oven en bij het voorbereiden van een inductieaansluiting.'}
        </p>

        <a
          href={business.googleReviewsUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackSocial('google', 'perilex-hero')}
          className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary underline-offset-4 hover:underline"
        >
          <Star className="size-4 fill-current" aria-hidden />
          {ratingLine(lang)}
          <ExternalLink className="size-3.5" aria-hidden />
        </a>

        <ul className="mt-6 grid gap-2 text-base text-muted-foreground sm:grid-cols-3">
          <li>{en ? 'Photos are optional; an assessment from photos is free.' : 'Foto\u2019s zijn optioneel; beoordelen op basis van foto\u2019s is gratis.'}</li>
          <li>{en ? 'Amounts incl. VAT, confirmed before we start.' : 'Bedragen incl. btw, bevestigd voordat we beginnen.'}</li>
          <li>{en ? 'Work to NEN 1010 \u2014 the Dutch installation standard.' : 'Werk volgens NEN 1010 \u2014 de Nederlandse installatienorm.'}</li>
        </ul>

        {/* Beeld compact: geen kader, vaste hoogte, binnen de contentbreedte. */}
          <figure className="mt-7 flex min-w-0 flex-wrap items-center gap-4 sm:gap-5">
          <img
            src={heroImg560.url}
            srcSet={`${heroImg560.url} 560w, ${heroImg1120.url} 1120w`}
            sizes="(min-width: 640px) 176px, 128px"
            width={1120}
            height={1120}
            alt={en
              ? 'Illustration of a five-pin Perilex plug, the connection type used for hobs and cookers in the Netherlands'
              : 'Illustratie van een vijfpolige Perilex-stekker, de aansluiting die in Nederland voor kookplaten en fornuizen wordt gebruikt'}
            className="h-32 w-32 shrink-0 object-contain sm:h-44 sm:w-44"
            loading="eager"
            fetchPriority="high"
            decoding="async"
          />
          <figcaption className="min-w-0 text-sm text-muted-foreground">
            {en
              ? 'Illustration of a Perilex plug in VoltFix styling \u2014 a rendering, not a photo of a completed VoltFix job.'
              : 'Illustratie van een Perilex-stekker in VoltFix-stijl \u2014 een render, geen foto van een uitgevoerd VoltFix-project.'}
          </figcaption>
        </figure>

        <nav aria-label={en ? 'On this page' : 'Op deze pagina'} className="mt-7 flex flex-wrap gap-x-5 border-t border-border pt-3 text-base [&>a]:inline-flex [&>a]:min-h-11 [&>a]:items-center">
          <a href="#situaties" className="font-semibold text-primary underline underline-offset-4">{en ? 'Your situation' : 'Jouw situatie'}</a>
          <a href="#tarieven" className="font-semibold text-primary underline underline-offset-4">{en ? 'Rates' : 'Tarieven'}</a>
          <a href="#werkwijze" className="font-semibold text-primary underline underline-offset-4">{en ? 'How it works' : 'Werkwijze'}</a>
          <a href="#vragen" className="font-semibold text-primary underline underline-offset-4">{en ? 'Questions' : 'Vragen'}</a>
        </nav>
      </div>
    </section>

    {/* SITUATIES */}
    <section id="situaties" className="scroll-mt-28 border-b border-border">
      <div className="mx-auto max-w-5xl px-4 py-12">
        <h2 className="text-2xl font-bold sm:text-3xl">{en ? 'Choose your situation' : 'Kies je situatie'}</h2>
        <p className="mt-3 max-w-2xl text-base text-muted-foreground">
          {en ? 'You do not need to work out how many phases you have. We check that.' : 'Je hoeft zelf niet vast te stellen hoeveel fasen je hebt. Dat controleren wij.'}
        </p>
        <div className="mt-7 grid gap-5 lg:grid-cols-3">
          {primarySituations.map(situation => {
            const copy = situation[l];
            const standardJob = situation.ctaId === 'card_connect_existing';
            return <article key={situation.ctaId} className="flex min-w-0 flex-col break-words rounded-lg border border-border bg-card p-5 sm:p-6">
              <h3 className="text-lg font-bold">{copy.title}</h3>
              {standardJob && <>
                <Price amount={standard} net={standardNet} />
                <p className="mt-1 text-sm font-medium text-muted-foreground">{perilexStandardScope[l]}</p>
              </>}
              <p className="mt-3 text-base leading-relaxed text-muted-foreground">{copy.body}</p>
              {copy.checklist && <ul className="mt-3 space-y-2 text-base leading-relaxed">
                {copy.checklist.map(item => <li key={item} className="grid grid-cols-[auto_minmax(0,1fr)] gap-2">
                  <Check className="mt-1 size-4 shrink-0 text-primary" aria-hidden /><span className="min-w-0">{item}</span>
                </li>)}
              </ul>}
              <p className="mt-3 text-base leading-relaxed">{copy.step}</p>
              {standardJob && <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{perilexPriorityLine(lang)}</p>}
              <Button variant={standardJob ? 'cta' : 'outline'} size="lg" onClick={() => start(situation.ctaId)} className="mt-5 h-auto min-h-12 w-fit whitespace-normal px-4 py-3">
                {ctaLabel(situation.ctaId, lang)}
              </Button>
            </article>;
          })}
        </div>
        <p className="mt-4 text-sm text-muted-foreground">{perilexRequestNote[l]}</p>
        {otherSituations.map(situation => {
          const copy = situation[l];
          return <div key={situation.ctaId} className="mt-5 flex min-w-0 flex-col gap-4 break-words rounded-lg border border-border p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <h3 className="text-base font-bold">{copy.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{copy.body}</p>
            </div>
            <Button variant="outline" size="lg" onClick={() => start(situation.ctaId)} className="h-auto min-h-12 w-fit shrink-0 whitespace-normal px-4 py-3">
              {ctaLabel(situation.ctaId, lang)}
            </Button>
          </div>;
        })}
        <p className="mt-6 rounded-lg border border-border bg-card p-5 text-base leading-relaxed">
          {en ? 'A tripping circuit, a warm connection, a burning smell or sparks? Do not use the appliance and call us: ' : 'Slaat de groep af, wordt de aansluiting warm, ruik je een brandlucht of zie je vonken? Gebruik het apparaat niet en bel ons: '}
          <a href={telHref} className="whitespace-nowrap font-semibold text-primary underline underline-offset-4">{business.phoneDisplay}</a>.
        </p>
      </div>
    </section>

    {/* KORT ANTWOORD */}
    <section id="kosten" className="scroll-mt-28 border-b border-border">
      <div className="mx-auto max-w-3xl px-4 py-12">
        <h2 className="text-2xl font-bold sm:text-3xl">
          {en ? 'How much does a Perilex connection cost in Amsterdam?' : 'Wat kost Perilex aansluiten in Amsterdam?'}
        </h2>
        <p className="mt-4 text-base leading-relaxed sm:text-lg">
          {en
            ? `The fixed rate to connect the Perilex plug to your appliance is ${standard} (${standardNet}). It applies when an existing, suitable Perilex socket and a working, suitable cooking circuit are already in place. Call-out, connecting and testing are included; the Perilex plug and connection cable are not. ${priority} is the total rate for exactly the same job with priority within 24 hours, only when we confirm availability and never guaranteed \u2014 it is not a surcharge on top of the standard rate.`
            : `Het vaste aansluittarief voor de Perilex-stekker op je apparaat is ${standard} (${standardNet}). Dat geldt wanneer er een bestaande, geschikte Perilex-wandcontactdoos \u00e9n een werkende, geschikte kookgroep aanwezig zijn. Voorrijden, aansluiten en testen zijn inbegrepen; de Perilex-stekker en aansluitkabel niet. ${priority} is het totale tarief voor exact dezelfde klus met voorrang binnen 24 uur, alleen bij bevestigde beschikbaarheid en nooit gegarandeerd \u2014 het is geen toeslag bovenop het standaardtarief.`}
        </p>
        <p className="mt-3 text-base leading-relaxed sm:text-lg">
          {en
            ? `A new cable, a new circuit, a socket outlet, a change to the consumer unit, relocation or building work is assessed and quoted separately. A site visit with advice costs ${survey} and is deducted in full from the final invoice, only when VoltFix carries out the quoted work.`
            : `Een nieuwe kabel, nieuwe groep, wandcontactdoos, groepenkastaanpassing, verplaatsing of bouwkundig werk wordt beoordeeld en apart geoffreerd. Een schouw met advies op locatie kost ${survey} en wordt volledig verrekend op de eindfactuur, alleen wanneer VoltFix de geoffreerde werkzaamheden uitvoert.`}
        </p>
      </div>
    </section>

    {/* TARIEVEN */}
    <section id="tarieven" className="scroll-mt-28 border-b border-border">
      <div className="mx-auto max-w-5xl px-4 py-12">
        <h2 className="text-2xl font-bold sm:text-3xl">{en ? 'Rates and site visit' : 'Tarieven en schouw'}</h2>
        <p className="mt-3 max-w-2xl text-base text-muted-foreground">
          {en ? 'Two rates for the same straightforward job, plus a separate route when the situation has to be assessed first.' : 'Twee tarieven voor dezelfde eenvoudige klus, plus een aparte route wanneer de situatie eerst beoordeeld moet worden.'}
        </p>
        <div className="mt-7 grid gap-5 md:grid-cols-2">
          <article className="flex min-w-0 flex-col break-words rounded-lg border border-border bg-card p-5 sm:p-6">
            <h3 className="text-lg font-bold">{en ? 'Connect the appliance' : 'Apparaat aansluiten'}</h3>
            <Price amount={standard} net={standardNet} />
            <p className="mt-2 text-base text-muted-foreground">{perilexHeroConditionLine[l]}</p>
            <p className="mt-2 text-sm font-medium text-muted-foreground">{perilexStandardScope[l]}</p>
            <Button variant="cta" size="lg" onClick={() => start('rate_standard')} className="mt-5 h-auto min-h-12 w-fit whitespace-normal px-4 py-3">{ctaLabel('rate_standard', lang)}</Button>
          </article>
          <article className="flex min-w-0 flex-col break-words rounded-lg border border-border bg-card p-5 sm:p-6">
            <h3 className="text-lg font-bold">{en ? 'Same job, priority within 24 hours' : 'Dezelfde klus, voorrang binnen 24 uur'}</h3>
            <Price amount={priority} net={priorityNet} />
            <p className="mt-2 text-base text-muted-foreground">
              {en ? 'Total rate, not a surcharge on top of the standard rate. Only when we confirm availability; never guaranteed.' : 'Totaaltarief, geen toeslag bovenop het standaardtarief. Alleen bij bevestigde beschikbaarheid; nooit gegarandeerd.'}
            </p>
            <p className="mt-2 text-sm font-medium text-muted-foreground">{perilexStandardScope[l]}</p>
            <Button variant="outline" size="lg" onClick={() => start('rate_priority')} className="mt-5 h-auto min-h-12 w-fit whitespace-normal px-4 py-3">{ctaLabel('rate_priority', lang)}</Button>
          </article>
        </div>
        <div className="mt-5 rounded-lg border border-border bg-card p-5 sm:p-6">
          <h3 className="text-lg font-bold">{en ? 'Site visit and advice' : 'Schouw en advies op locatie'}</h3>
          <Price amount={survey} net={surveyNet} />
          <p className="mt-2 max-w-2xl text-base text-muted-foreground">
            {perilexDeductibleNote[en ? 'en' : 'nl']} {en
              ? 'You only book a site visit when you choose it here explicitly; assessing your situation from a photo or the model details is free.'
              : 'Je boekt een schouw alleen als je hier expliciet voor kiest; je situatie laten beoordelen op basis van een foto of modelgegevens is gratis.'}
          </p>
          <Button variant="outline" size="lg" onClick={() => start('rate_survey')} className="mt-5 h-auto min-h-12 w-fit whitespace-normal px-4 py-3">{ctaLabel('rate_survey', lang)}</Button>
        </div>
        <p className="mt-4 text-base text-muted-foreground">
          {en
            ? 'A new cable, new circuit, socket outlet, consumer unit change, relocation or building work is assessed and quoted separately.'
            : 'Een nieuwe kabel, nieuwe groep, wandcontactdoos, groepenkastaanpassing, verplaatsing of bouwkundig werk wordt apart beoordeeld en geoffreerd.'}
        </p>
      </div>
    </section>

    {/* WERKWIJZE */}
    <section id="werkwijze" className="scroll-mt-28 border-b border-border">
      <div className="mx-auto max-w-5xl px-4 py-12">
        <h2 className="text-2xl font-bold sm:text-3xl">{en ? 'How it works' : 'Zo werkt het'}</h2>
        <div className="mt-7 grid gap-5 md:grid-cols-3">
          {perilexSteps[en ? 'en' : 'nl'].map(([number, title, body]) =>
            <div key={number}>
              <span className="text-sm font-bold text-primary tabular-nums">{number}</span>
              <h3 className="mt-2 text-lg font-bold">{title}</h3>
              <p className="mt-2 text-base leading-relaxed text-muted-foreground">{body}</p>
            </div>)}
        </div>
        <div className="mt-7"><PrimaryCta id="closing_primary" /></div>
      </div>
    </section>

    {/* INHOUDELIJKE UITLEG */}
    <section id="uitleg" className="scroll-mt-28 border-y border-border">
      <div className="mx-auto max-w-3xl px-4 py-12">
        <h2 className="text-2xl font-bold sm:text-3xl">{en ? 'Plug, socket, cooking circuit and mains supply' : 'Stekker, wandcontactdoos, kookgroep en netaansluiting'}</h2>
        <div className="mt-5 space-y-4 text-base leading-relaxed">
          <p>{en
            ? 'The plug is the part on your appliance cable. The socket is the connection point in the wall. The cooking circuit is the separate, heavier circuit in the consumer unit that protects that point. The mains supply is what the grid operator brings into the building. These are four different things, and each one can be the reason a job is simple or not.'
            : 'De stekker zit aan de kabel van je apparaat. De wandcontactdoos is het aansluitpunt in de muur. De kookgroep is de aparte, zwaardere groep in de groepenkast die dat punt beveiligt. De netaansluiting is wat de netbeheerder het pand in brengt. Dat zijn vier verschillende dingen, en elk ervan kan bepalen of een klus eenvoudig is of niet.'}</p>
          <p>{en
            ? 'A Perilex socket does not prove how it is wired. The same socket shape occurs on a single-phase installation with one heavier cooking circuit and on an installation where two or three phases are actually connected. "Two phases" is therefore not automatically 400 V, and the wattage on the appliance box does not by itself decide which connection you need.'
            : 'Een Perilex-stopcontact bewijst niet hoe het is aangesloten. Dezelfde stopcontactvorm komt voor bij een eenfase-installatie met \u00e9\u00e9n zwaardere kookgroep en bij een installatie waar werkelijk twee of drie fasen zijn aangesloten. \u201e2-fase\u201d betekent dus niet automatisch 400 V, en het wattage op de doos van je apparaat bepaalt op zichzelf niet welke aansluiting je nodig hebt.'}</p>
          <p>{en
            ? 'What does decide it: the manufacturer\u2019s connection diagram for your appliance, the wiring and circuit actually present, and a check on site. That is why we never ask you to measure anything live or to remove any cover. Send what you can see, or let us assess it.'
            : 'Wat het w\u00e9l bepaalt: het aansluitschema van de fabrikant van jouw apparaat, de werkelijk aanwezige bedrading en groep, en een controle ter plaatse. Daarom vragen wij je nooit zelf onder spanning te meten of een afdekking te verwijderen. Stuur wat je kunt zien, of laat het ons beoordelen.'}</p>
          <p>{en ? 'More background: ' : 'Meer achtergrond: '}
            <Link to={en ? '/en-gb/perilex-plug' : '/perilex-stekker'} className="font-semibold text-primary underline underline-offset-4">{en ? 'about the Perilex plug' : 'over de Perilex-stekker'}</Link>
            {en ? ', ' : ', '}
            <Link to={en ? '/en-gb/three-phase-connection-amsterdam' : '/3-fase-aansluiting-amsterdam'} className="font-semibold text-primary underline underline-offset-4">{en ? 'three-phase connection in Amsterdam' : '3-fase aansluiting in Amsterdam'}</Link>
            {en ? ' and ' : ' en '}
            <Link to={en ? '/en-gb/groepenkast-amsterdam' : '/groepenkast-amsterdam'} className="font-semibold text-primary underline underline-offset-4">{en ? 'fuse box replacement' : 'groepenkast vervangen'}</Link>.
          </p>
        </div>
      </div>
    </section>

    {/* STAPPENPLAN: gewone tekst zonder HowTo-schema */}
    <section id="stappenplan" className="scroll-mt-28 border-b border-border">
      <div className="mx-auto max-w-3xl px-4 py-12">
        <h2 className="text-2xl font-bold sm:text-3xl">{en ? 'Connecting a Perilex plug: step by step (two-phase and three-phase)' : <>Perilex aansluiten: stap voor stap (<span className="whitespace-nowrap">2-fase</span> en <span className="whitespace-nowrap">3-fase</span>)</>}</h2>
        <p className="mt-4 text-base leading-relaxed">
          {en
            ? 'Connecting a Perilex plug takes seven steps. The order is the same for a two-phase and a three-phase connection. The difference is in the number of phases that are actually connected and in the links on the terminal block of the appliance.'
            : 'Een Perilex aansluiten gaat in zeven stappen. De volgorde is dezelfde bij een 2-fase en een 3-fase aansluiting; het verschil zit in het aantal fasen dat werkelijk is aangesloten en in de bruggen op het aansluitblok van het apparaat.'}
        </p>
        <p role="note" className="mt-5 rounded-lg border-2 border-primary/40 bg-card p-5 text-base leading-relaxed">
          <strong>{en ? 'Please note:' : 'Let op:'}</strong>{' '}
          {en
            ? 'working on a Perilex connection is not without risk. Do not measure anything live and do not remove any covers. A mistake in the wiring or the links can damage the appliance or the installation. First have an electrician check how the connection was made, and do not connect it yourself if you are unsure. If the connection is warm, or you notice a burning smell or sparks: do not use the appliance and call us:'
            : 'werken aan een Perilex-aansluiting is niet zonder risico. Meet niet zelf onder spanning en verwijder geen afdekkingen. Een fout in de bedrading of in de bruggen kan het apparaat of de installatie beschadigen. Laat eerst een vakman vaststellen hoe de aansluiting is uitgevoerd en sluit bij twijfel niet zelf aan. Bij een warme aansluiting, brandlucht of vonken: gebruik het apparaat niet en bel ons:'}{' '}
          <a href={telHref} className="whitespace-nowrap font-semibold text-primary underline underline-offset-4">{business.phoneDisplay}</a>.
        </p>
        <ol className="mt-7 space-y-5">
          {(en ? perilexConnectStepsEn : perilexConnectStepsNl).map(([title, body], index) =>
            <li key={title} className="grid grid-cols-[auto_minmax(0,1fr)] gap-4">
              <span className="text-sm font-bold text-primary tabular-nums">{String(index + 1).padStart(2, '0')}</span>
              <div className="min-w-0">
                <h3 className="text-lg font-bold">{title}</h3>
                <p className="mt-1 text-base leading-relaxed text-muted-foreground">{body}</p>
              </div>
            </li>)}
        </ol>
        <p className="mt-7 text-base leading-relaxed">
          <strong>{en ? 'Two-phase or three-phase?' : '2-fase of 3-fase?'}</strong>{' '}
          {en
            ? 'With two phases, the power is divided over two phases; that is enough for most induction hobs. With three phases, the load is divided over three, which a heavy cooker or a large hob may need. The manufacturer\u2019s diagram and the existing wiring decide which version applies, not the shape of the plug.'
            : 'Bij 2-fase wordt het vermogen over twee fasen verdeeld; dat is bij de meeste inductiekookplaten voldoende. Bij 3-fase wordt de belasting over drie fasen verdeeld, wat een zwaar fornuis of een grote kookplaat kan vragen. Het fabrikantschema van je apparaat en de aanwezige bedrading bepalen welke variant geldt, niet de vorm van de stekker.'}
        </p>
        <p className="mt-7 text-base font-semibold">{en ? 'Rather have it done? VoltFix connects your Perilex plug at a fixed rate.' : 'Liever laten doen? VoltFix sluit je Perilex aan voor een vast tarief.'}</p>
        <div className="mt-4"><PrimaryCta id="closing_primary" /></div>
      </div>
    </section>

    {/* FAQ */}
    <div id="vragen" className="scroll-mt-28"><ServiceFaq faqs={perilexFaqs(lang)} /></div>

    {/* WERKGEBIED + INTERNE LINKS */}
    <NeighborhoodLinks
      title={en ? 'Perilex connections across Amsterdam' : 'Perilex aansluiten in heel Amsterdam'}
      intro={en ? 'We work in Amsterdam and the surrounding area.' : 'We werken in Amsterdam en omgeving.'}
      lang={lang}
    />
    <RelatedServices currentPath={path} />

    {/* AFSLUITENDE AANVRAAG */}
    <section id="aanvragen" className="scroll-mt-28 border-t border-border">
      <div className="mx-auto max-w-3xl px-4 py-12">
        <h2 className="text-2xl font-bold sm:text-3xl">{en ? 'Start your request' : 'Start je aanvraag'}</h2>
        <p className="mt-3 text-base leading-relaxed text-muted-foreground">{perilexAvailabilityLine[en ? 'en' : 'nl']}</p>
        {canBook
          ? <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap"><PrimaryCta id="closing_primary" /><Button variant="outline" size="xl" onClick={() => start('card_unsure')} className="h-auto min-h-12 whitespace-normal px-5 py-3"><Camera aria-hidden />{ctaLabel('card_unsure', lang)}</Button></div>
          : <>
            <p className="mt-4 text-base leading-relaxed">
              {en ? 'Online requests for this service are not open yet. Call or message us and we will arrange it directly.' : 'Online aanvragen staat voor deze dienst nog niet open. Bel of app ons, dan regelen we het direct.'}
            </p>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <Button asChild variant="call" size="xl" className="h-auto min-h-12 whitespace-normal px-5 py-3"><a href={telHref}><Phone aria-hidden />{en ? `Call ${business.phoneDisplay}` : `Bel ${business.phoneDisplay}`}</a></Button>
              <Button asChild variant="whatsapp" size="xl" className="h-auto min-h-12 whitespace-normal px-5 py-3"><a href={wa} target="_blank" rel="noopener noreferrer"><WhatsAppIcon className="size-5" ariaLabel="WhatsApp" />WhatsApp</a></Button>
            </div>
          </>}
      </div>
    </section>

    {canBook && <PerilexBooking lang={lang} open={open} onClose={close} sourcePage={path} request={request as never} />}
  </div>;
}
