-- Alleen in een lege tijdelijke testdatabase na 0010, met de drie Supabase-rollen.
BEGIN;
DO $$
DECLARE
  rol text;
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  c uuid := gen_random_uuid();
  eerste uuid := gen_random_uuid();
  f jsonb;
BEGIN
  FOREACH rol IN ARRAY ARRAY['anon','authenticated'] LOOP
    ASSERT NOT has_table_privilege(rol,'public.stap_gebeurtenissen','SELECT,INSERT,UPDATE,DELETE');
    ASSERT NOT has_function_privilege(rol,'public.stappen_overzicht(date,date)','EXECUTE');
    ASSERT NOT has_function_privilege(rol,'public.stappen_opschonen()','EXECUTE');
  END LOOP;
  ASSERT has_function_privilege('service_role','public.stappen_overzicht(date,date)','EXECUTE');
  ASSERT (SELECT relrowsecurity FROM pg_class WHERE oid='public.stap_gebeurtenissen'::regclass);
  INSERT INTO public.stap_gebeurtenissen
    (id,poging,volgnummer,formulier,versie,pad,taal,soort,stap,seconden,ontvangen_op)
  SELECT id,p,n,'perilex','huidig-1','/','nl',s,k,t,ontvangen FROM (VALUES
    (eerste,a,3,'getoond','foto',10,now()-interval '27 hours'),
    (gen_random_uuid(),a,1,'getoond','situatie',0,now()-interval '25 hours'),
    (gen_random_uuid(),a,2,'voltooid','situatie',10,now()-interval '25 hours'),
    (gen_random_uuid(),b,1,'getoond','overzicht',0,now()-interval '27 hours'),
    (gen_random_uuid(),b,4,'verzonden','overzicht',60,now()),
    (gen_random_uuid(),b,2,'fout','overzicht',30,now()),
    (gen_random_uuid(),b,3,'fout','overzicht',40,now()),
    (gen_random_uuid(),c,1,'getoond','foto',0,now()-interval '24 hours')
  ) v(id,p,n,s,k,t,ontvangen);
  BEGIN
    INSERT INTO public.stap_gebeurtenissen
      (id,poging,volgnummer,formulier,versie,pad,taal,soort,stap,seconden)
      VALUES (eerste,a,4,'perilex','huidig-1','/','nl','verzonden','foto',20);
    RAISE EXCEPTION 'Dubbel id aanvaard';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  INSERT INTO public.stap_gebeurtenissen (id,poging,volgnummer,formulier,versie,pad,taal,soort,stap,seconden)
    VALUES (gen_random_uuid(),gen_random_uuid(),1,'sparky','nieuw-2','/','nl','getoond','nieuwe_stap',0);
  ASSERT (SELECT ontvangen_op = date_trunc('hour',now()) FROM public.stap_gebeurtenissen WHERE versie='nieuw-2');
  DELETE FROM public.stap_gebeurtenissen WHERE versie='nieuw-2';
  f := public.stappen_overzicht(current_date-5,current_date+1)->'formulieren'->0;
  ASSERT f @> '{"gestart":3,"verzonden":1,"metFout":1,"afgehaakt":1,"bezig":1,"mediaanSeconden":60,
    "stappen":[{"code":"foto","gestopt":1,"bereikt":2},{"code":"situatie","voltooid":1,"mediaanSeconden":10},{"code":"overzicht","voltooid":1}],
    "herkomst":[{"herkomst":null,"gestart":3}],"apparaat":[{"apparaat":null,"verzonden":1}]}', f::text;
  UPDATE public.stap_gebeurtenissen SET ontvangen_op = CASE WHEN volgnummer=1
    THEN timestamptz '2026-03-28 23:00Z' ELSE timestamptz '2026-03-29 22:00Z' END WHERE poging=b;
  f := public.stappen_overzicht('2026-03-29','2026-03-29')->'formulieren'->0;
  ASSERT f @> '{"perDag":[{"dag":"2026-03-29","gestart":1,"verzonden":1}]}';
  ASSERT public.stappen_overzicht('2026-03-30','2026-03-30')->'formulieren' = '[]'::jsonb;
  UPDATE public.stap_gebeurtenissen SET ontvangen_op=now()-interval '15 months' WHERE poging=c;
  PERFORM public.stappen_opschonen();
  ASSERT NOT EXISTS (SELECT FROM public.stap_gebeurtenissen WHERE poging=c);
END;
$$;
ROLLBACK;
