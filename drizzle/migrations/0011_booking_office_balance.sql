-- De privéreden en de uitvoerder horen niet in de voor de monteur zichtbare notitie.
-- Een geweigerde opdracht houdt haar sleutel, ook als het saldo later weer klopt.
CREATE TABLE public.booking_office_changes (
  change_key uuid PRIMARY KEY,
  fingerprint bytea NOT NULL,
  actor_id uuid NOT NULL,
  actor_label text,
  technician_id uuid NOT NULL,
  account_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  transaction_id uuid UNIQUE,
  reason text,
  amount_cents integer,
  balance_after_cents integer CHECK (balance_after_cents >= 0),
  CHECK (num_nonnulls(transaction_id, reason, amount_cents, balance_after_cents) IN (0,4))
);
ALTER TABLE public.booking_office_changes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.booking_office_changes FROM PUBLIC, anon, authenticated, service_role;
--> statement-breakpoint
CREATE FUNCTION public.booking_office_balance(_request jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
DECLARE
  v_email text := lower(btrim(_request->>'email'));
  v_actor uuid := (_request->>'actor')::uuid;
  v_tech uuid := (_request->>'technician')::uuid;
  c jsonb := _request->'change';
  v_key uuid := (c->>'key')::uuid;
  v_account uuid := (c->>'account')::uuid;
  v_before integer := (c->>'before')::integer;
  v_amount integer := (c->>'amount')::integer;
  v_reason text := btrim(c->>'reason');
  v_hash bytea := sha256(convert_to((_request - 'actorLabel')::text, 'UTF8'));
  v_row public.contractors%ROWTYPE;
  v_ids uuid[];
  v_previous public.booking_office_changes%ROWTYPE;
  v_tx uuid;
  v_history jsonb;
  v_replay boolean := false;
  denied CONSTANT jsonb := '{"ok":false}';
BEGIN
  IF (_request->>'action') IS DISTINCT FROM 'office' OR coalesce(v_email,'') = ''
     OR v_actor IS NULL OR v_tech IS NULL THEN RETURN denied; END IF;
  IF c IS NOT NULL THEN
    IF v_key IS NULL OR v_account IS NULL OR v_before IS NULL OR v_amount IS NULL
       OR v_amount = 0 OR v_amount NOT BETWEEN -999999999 AND 999999999
       OR coalesce(c->>'kind','') NOT IN ('credit','correction')
       OR (c->>'kind' = 'credit' AND v_amount < 0)
       OR coalesce(length(v_reason),0) NOT BETWEEN 1 AND 200 OR v_reason !~ '[^[:space:]]'
       OR v_before::bigint + v_amount NOT BETWEEN 0 AND 2147483647 THEN RETURN denied; END IF;

    -- De unieke sleutel laat een tweede verzoek wachten op de eerste transactie.
    INSERT INTO public.booking_office_changes(change_key,fingerprint,actor_id,actor_label,technician_id,account_id)
      VALUES (v_key,v_hash,v_actor,left(_request->>'actorLabel',254),v_tech,v_account)
      ON CONFLICT (change_key) DO NOTHING;
    IF NOT FOUND THEN
      SELECT * INTO STRICT v_previous FROM public.booking_office_changes WHERE change_key = v_key;
      IF v_previous.fingerprint <> v_hash OR v_previous.transaction_id IS NULL THEN RETURN denied; END IF;
      v_replay := true;
    END IF;
  END IF;

  -- Dezelfde rij en vergrendelvolgorde als booking_charge. Na wachten opnieuw tellen.
  SELECT array_agg(id) INTO v_ids FROM
    (SELECT id FROM public.contractors WHERE lower(btrim(email)) = v_email ORDER BY id FOR UPDATE) q;
  IF cardinality(v_ids) IS DISTINCT FROM 1 THEN RETURN denied; END IF;
  SELECT * INTO v_row FROM public.contractors WHERE lower(btrim(email)) = v_email;
  IF v_row.id IS DISTINCT FROM v_ids[1] OR v_row.is_test IS NOT FALSE OR v_row.is_active IS NOT TRUE
     OR (SELECT count(*) FROM public.contractors WHERE lower(btrim(email)) = v_email) <> 1
     OR (c IS NOT NULL AND v_row.id <> v_account) THEN RETURN denied; END IF;

  IF c IS NOT NULL AND NOT v_replay THEN
    IF v_row.balance_cents IS DISTINCT FROM v_before THEN RETURN denied; END IF;
    UPDATE public.contractors SET balance_cents = balance_cents + v_amount
      WHERE id = v_row.id RETURNING * INTO STRICT v_row;
    INSERT INTO public.contractor_transactions(contractor_id,amount_cents,balance_after_cents,kind,note,created_at)
      VALUES (v_row.id,v_amount,v_row.balance_cents,c->>'kind',
        CASE WHEN c->>'kind' = 'credit' THEN 'Opwaardering via kantoor' ELSE 'Correctie via kantoor' END,
        clock_timestamp()) RETURNING id INTO v_tx;
    UPDATE public.booking_office_changes SET transaction_id = v_tx, reason = v_reason,
      amount_cents = v_amount, balance_after_cents = v_row.balance_cents WHERE change_key = v_key;
  END IF;

  SELECT coalesce(jsonb_agg(jsonb_build_object(
    'id',t.id,'at',t.created_at,'kind',t.kind,'amount',t.amount_cents,'after',t.balance_after_cents,
    'reason',a.reason,'actor',coalesce(a.actor_label,a.actor_id::text)
  ) ORDER BY t.created_at DESC,t.id DESC),'[]'::jsonb) INTO v_history
  FROM (SELECT * FROM public.contractor_transactions WHERE contractor_id = v_row.id
        ORDER BY created_at DESC,id DESC LIMIT 50) t
  LEFT JOIN public.booking_office_changes a ON a.transaction_id = t.id AND a.account_id = t.contractor_id;
  RETURN jsonb_build_object('ok',true,'account',v_row.id,'balance',v_row.balance_cents,
    'replay',v_replay,'history',v_history);
END $$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.booking_office_balance(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.booking_office_balance(jsonb) TO service_role;
