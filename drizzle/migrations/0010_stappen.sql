CREATE TABLE public.stap_gebeurtenissen (
  id uuid PRIMARY KEY,
  poging uuid NOT NULL,
  volgnummer smallint NOT NULL CHECK (volgnummer BETWEEN 1 AND 200),
  UNIQUE (poging, volgnummer),
  formulier text NOT NULL CHECK (formulier IN ('groepenkast','perilex','sparky')),
  versie text NOT NULL CHECK (versie = 'huidig-1'),
  pad text NOT NULL CHECK (pad ~ '^/[a-z0-9/-]{0,199}$'),
  taal text NOT NULL CHECK (taal IN ('nl','en')),
  soort text NOT NULL CHECK (soort IN ('getoond','voltooid','verzonden','gesloten','doorverwezen','fout')),
  stap text NOT NULL CHECK (
    (formulier = 'groepenkast' AND stap IN ('pakket','opties','foto','moment','gegevens','overzicht')) OR
    (formulier = 'perilex' AND stap IN ('situatie','foto','moment','gegevens','overzicht')) OR
    (formulier = 'sparky' AND stap IN ('begin','vraag_situatie','vraag_wat','vraag_werk','vraag_waar','vraag_woning','vraag_vertrek','vraag_vertrekken','vraag_storing','vraag_merkt','vraag_stroom','vraag_buren','vraag_apparaat','vraag_apparaten','vraag_gekozen','vraag_geschikt','vraag_plek','vraag_afstand','vraag_fase','vraag_fasen','vraag_meterkast','vraag_groepen','vraag_leidingen','vraag_afwerking','vraag_tekening','vraag_reden','vraag_wensen','vraag_planning','vraag_wanneer_nodig','kast_route','kast_plan','kast_groepen','kast_existing','kast_now','kast_later','kast_fase','kast_opmerking','vraag_foto_aansluiting','vraag_foto_plek','vraag_foto_meterkast','check','opgelost','gevaar','uitkomst','wanneer','dag','tijd','adres','klaar'))
  ),
  -- Verstreken tijd sinds openen. Volgnummer bepaalt de volgorde, ook bij gelijke tijden.
  seconden integer NOT NULL CHECK (seconden BETWEEN 0 AND 31536000 AND seconden % 5 = 0),
  herkomst text CHECK (herkomst IN ('ads','organic','direct','referral','other_ads')),
  apparaat text CHECK (apparaat IN ('mobile','tablet','desktop')),
  ontvangen_op timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX stap_ontvangen ON public.stap_gebeurtenissen (ontvangen_op);
--> statement-breakpoint
ALTER TABLE public.stap_gebeurtenissen ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
REVOKE ALL ON public.stap_gebeurtenissen FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
GRANT SELECT, INSERT, DELETE ON public.stap_gebeurtenissen TO service_role;
--> statement-breakpoint
CREATE FUNCTION public.stappen_opschonen() RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  DELETE FROM public.stap_gebeurtenissen WHERE ontvangen_op < now() - interval '14 months';
$$;
--> statement-breakpoint
CREATE FUNCTION public.stappen_overzicht(_vanaf date, _tot date) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
WITH pogingen AS (
  SELECT poging, formulier, versie,
    (min(ontvangen_op) AT TIME ZONE 'Europe/Amsterdam')::date AS dag,
    max(ontvangen_op) <= now() - interval '24 hours' AS stil,
    bool_or(soort='verzonden') AS verzonden,
    bool_or(soort='doorverwezen') AS verwezen,
    bool_or(soort='fout') AS fout,
    min(seconden) FILTER (WHERE soort='verzonden') AS duur,
    (array_agg(stap ORDER BY volgnummer DESC) FILTER (WHERE soort='getoond'))[1] AS laatste,
    (array_agg(herkomst ORDER BY volgnummer))[1] AS herkomst,
    (array_agg(apparaat ORDER BY volgnummer))[1] AS apparaat
  FROM public.stap_gebeurtenissen
  GROUP BY poging, formulier, versie
  HAVING min(ontvangen_op) >= _vanaf::timestamp AT TIME ZONE 'Europe/Amsterdam'
     AND min(ontvangen_op) < (_tot+1)::timestamp AT TIME ZONE 'Europe/Amsterdam'
), stappen AS (
  SELECT poging, formulier, versie, stap,
    bool_or(soort='getoond') AS gezien, bool_or(soort='voltooid') AS af,
    sum(greatest(0, seconden - vorige)) FILTER (
      WHERE vorig_soort='getoond' AND soort IN ('voltooid','verzonden')
    ) AS duur
  FROM (
    SELECT e.*, lag(seconden) OVER w AS vorige, lag(soort) OVER w AS vorig_soort
    FROM public.stap_gebeurtenissen e JOIN pogingen USING (poging,formulier,versie)
    WHERE soort IN ('getoond','voltooid','verzonden','gesloten')
    WINDOW w AS (PARTITION BY e.poging,e.formulier,e.versie,e.stap ORDER BY volgnummer)
  ) s GROUP BY poging, formulier, versie, stap
), cijfers AS (
  SELECT formulier, versie, stap AS code, count(*) FILTER (WHERE gezien) AS bereikt,
    count(*) FILTER (WHERE af) AS voltooid,
    count(*) FILTER (WHERE stil AND NOT verzonden AND NOT verwezen AND laatste=stap) AS gestopt,
    percentile_cont(0.5) WITHIN GROUP (ORDER BY s.duur) AS "mediaanSeconden"
  FROM stappen s JOIN pogingen USING (poging,formulier,versie)
  GROUP BY formulier, versie, stap
), verdeling AS (
  SELECT formulier, versie, dag, herkomst, apparaat, grouping(dag,herkomst,apparaat) AS groep,
    count(*) AS gestart, count(*) FILTER (WHERE verzonden) AS verzonden
  FROM pogingen GROUP BY formulier, versie, GROUPING SETS ((dag),(herkomst),(apparaat))
), totalen AS (
  SELECT formulier, versie, count(*) AS gestart, count(*) FILTER (WHERE verzonden) AS verzonden,
    count(*) FILTER (WHERE NOT verzonden AND verwezen) AS doorverwezen,
    count(*) FILTER (WHERE NOT verzonden AND NOT verwezen AND stil) AS afgehaakt,
    count(*) FILTER (WHERE NOT verzonden AND NOT verwezen AND NOT stil) AS bezig,
    count(*) FILTER (WHERE fout) AS "metFout",
    percentile_cont(0.5) WITHIN GROUP (ORDER BY duur) AS "mediaanSeconden"
  FROM pogingen GROUP BY formulier, versie
)
SELECT jsonb_build_object(
  'eersteMeting', (SELECT min(ontvangen_op) FROM public.stap_gebeurtenissen),
  'formulieren', coalesce(jsonb_agg(to_jsonb(t) || jsonb_build_object(
    'stappen', (SELECT jsonb_agg(to_jsonb(c)-'formulier'-'versie') FROM cijfers c
                 WHERE (c.formulier,c.versie)=(t.formulier,t.versie))
  ) || (
    SELECT jsonb_build_object(
      'perDag', jsonb_agg(jsonb_build_object('dag',dag,'gestart',gestart,'verzonden',verzonden) ORDER BY dag) FILTER (WHERE groep=3),
      'herkomst', jsonb_agg(jsonb_build_object('herkomst',herkomst,'gestart',gestart,'verzonden',verzonden)) FILTER (WHERE groep=5),
      'apparaat', jsonb_agg(jsonb_build_object('apparaat',apparaat,'gestart',gestart,'verzonden',verzonden)) FILTER (WHERE groep=6)
    ) FROM verdeling v WHERE (v.formulier,v.versie)=(t.formulier,t.versie)
  ) ORDER BY formulier,versie), '[]'::jsonb)
) FROM totalen t;
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.stappen_opschonen(), public.stappen_overzicht(date,date) FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.stappen_opschonen(), public.stappen_overzicht(date,date) TO service_role;
