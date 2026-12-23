-- Leadkosten van klussen in VoltFix Booking gaan van hetzelfde monteurssaldo als claim_lead.
-- Eén rij per sleutel van Booking: een sleutel schrijft hoogstens één keer af en boekt hoogstens één keer terug.
-- 'void' = gesloten zonder afschrijving, ook als de sleutel hier nog niet bekend was: een late afschrijving wordt geweigerd.
CREATE TABLE public.booking_charges (
  charge_key uuid PRIMARY KEY,
  status text NOT NULL CHECK (status IN ('charged', 'refunded', 'void')),
  contractor_id uuid REFERENCES public.contractors(id) ON DELETE SET NULL,
  amount_cents integer CHECK (amount_cents > 0),
  reference text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (status = 'void' OR amount_cents IS NOT NULL)
);
CREATE INDEX booking_charges_contractor_idx ON public.booking_charges (contractor_id);
ALTER TABLE public.booking_charges ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.booking_charges FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.booking_charges TO service_role;

-- `closed` waar: deze sleutel heeft niets (meer) afgeschreven en doet dat ook nooit meer.
-- Volgorde van vergrendelen: eerst de sleutel, dan de monteur. claim_lead kent de sleutel niet, dus geen kruislings wachten.
CREATE FUNCTION public.booking_charge(_key uuid, _email text, _amount_cents integer, _reference text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_email text := lower(btrim(_email));
  v_charge public.booking_charges%ROWTYPE;
  v_contractor public.contractors%ROWTYPE;
  v_known boolean;
  v_locked uuid[];
  v_ids uuid[];
  v_reason text;
BEGIN
  IF _key IS NULL OR coalesce(v_email, '') = '' OR _amount_cents IS NULL OR _amount_cents NOT BETWEEN 1 AND 100000 THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'invalid');
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('booking_charge:' || _key::text, 0));

  SELECT * INTO v_charge FROM public.booking_charges WHERE charge_key = _key;
  v_known := FOUND;
  IF v_known AND v_charge.status <> 'charged' THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'closed', 'closed', true);
  END IF;

  -- Eerst vergrendelen, dan opnieuw tellen: tijdens het wachten kan het adres bij een ander of bij meer monteurs zijn gezet.
  LOOP
    SELECT array_agg(x.id ORDER BY x.id) INTO v_locked FROM
      (SELECT id FROM public.contractors WHERE lower(btrim(email)) = v_email ORDER BY id FOR UPDATE) x;
    SELECT array_agg(id ORDER BY id) INTO v_ids FROM public.contractors WHERE lower(btrim(email)) = v_email;
    EXIT WHEN v_ids IS NOT DISTINCT FROM v_locked;
  END LOOP;
  IF cardinality(v_ids) = 1 THEN
    SELECT * INTO v_contractor FROM public.contractors WHERE id = v_ids[1];
  END IF;
  -- Ook bij een herhaling: de monteur kan sinds het afschrijven zijn stopgezet of een ander adres hebben. Alleen het saldo
  -- telt dan niet meer, want er is al betaald.
  v_reason := CASE
    WHEN cardinality(v_ids) > 1 THEN 'ambiguous'
    WHEN v_contractor.id IS NULL THEN 'not_linked'
    WHEN v_known AND (v_charge.contractor_id IS DISTINCT FROM v_contractor.id OR v_charge.amount_cents <> _amount_cents) THEN 'conflict'
    WHEN v_contractor.is_test THEN 'test_contractor'
    WHEN NOT v_contractor.is_active THEN 'inactive'
    WHEN NOT v_known AND v_contractor.balance_cents < _amount_cents THEN 'insufficient_balance'
  END;
  -- Een geweigerde herhaling zonder `closed`: het geld is er nog af. Booking beslist of het terugkomt (booking_reverse).
  IF v_known THEN
    RETURN CASE WHEN v_reason IS NULL THEN jsonb_build_object('ok', true, 'replay', true, 'balance_cents', v_contractor.balance_cents)
      ELSE jsonb_build_object('ok', false, 'reason', v_reason) END;
  END IF;
  -- Een eerste weigering sluit de sleutel, zodat dezelfde aanroep na een opwaardering niet alsnog afschrijft.
  INSERT INTO public.booking_charges (charge_key, status, contractor_id, amount_cents, reference)
    VALUES (_key, CASE WHEN v_reason IS NULL THEN 'charged' ELSE 'void' END, v_contractor.id, _amount_cents, _reference);
  IF v_reason IS NOT NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', v_reason, 'closed', true)
      || CASE WHEN v_reason = 'insufficient_balance' THEN jsonb_build_object('balance_cents', v_contractor.balance_cents) ELSE '{}'::jsonb END;
  END IF;

  UPDATE public.contractors SET balance_cents = balance_cents - _amount_cents
    WHERE id = v_contractor.id RETURNING * INTO v_contractor;
  INSERT INTO public.contractor_transactions (contractor_id, amount_cents, balance_after_cents, kind, note)
    VALUES (v_contractor.id, -_amount_cents, v_contractor.balance_cents, 'booking_claim', concat_ws(' ', 'Klus via Booking', _reference));
  RETURN jsonb_build_object('ok', true, 'replay', false, 'balance_cents', v_contractor.balance_cents);
END; $$;

-- Terugboeken, of een sleutel sluiten die niet of nooit is gebruikt. Ook voor een monteur die intussen niet meer actief is.
CREATE FUNCTION public.booking_reverse(_key uuid, _reference text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_charge public.booking_charges%ROWTYPE;
  v_balance integer;
BEGIN
  IF _key IS NULL THEN RETURN jsonb_build_object('ok', false, 'reason', 'invalid'); END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('booking_charge:' || _key::text, 0));
  SELECT * INTO v_charge FROM public.booking_charges WHERE charge_key = _key;
  IF NOT FOUND THEN
    INSERT INTO public.booking_charges (charge_key, status, reference) VALUES (_key, 'void', _reference);
    RETURN jsonb_build_object('ok', true, 'refunded_cents', 0);
  END IF;
  IF v_charge.status <> 'charged' THEN
    RETURN jsonb_build_object('ok', true, 'replay', true,
      'refunded_cents', CASE WHEN v_charge.status = 'refunded' THEN v_charge.amount_cents ELSE 0 END);
  END IF;

  UPDATE public.contractors SET balance_cents = balance_cents + v_charge.amount_cents
    WHERE id = v_charge.contractor_id RETURNING balance_cents INTO v_balance;
  -- De monteur is verwijderd, met alle transacties: er is niets meer om naar terug te boeken.
  IF NOT FOUND THEN
    UPDATE public.booking_charges SET status = 'void', updated_at = now() WHERE charge_key = _key;
    RETURN jsonb_build_object('ok', true, 'refunded_cents', 0);
  END IF;
  INSERT INTO public.contractor_transactions (contractor_id, amount_cents, balance_after_cents, kind, note)
    VALUES (v_charge.contractor_id, v_charge.amount_cents, v_balance, 'booking_refund',
      concat_ws(' ', 'Terugboeking klus via Booking', v_charge.reference));
  UPDATE public.booking_charges SET status = 'refunded', updated_at = now() WHERE charge_key = _key;
  RETURN jsonb_build_object('ok', true, 'refunded_cents', v_charge.amount_cents, 'balance_cents', v_balance);
END; $$;

-- Saldo per gevraagd adres. Zonder precies één monteur gaat er geen bedrag mee.
CREATE FUNCTION public.booking_balances(_emails text[])
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce(jsonb_agg(CASE
      WHEN m.n = 0 THEN jsonb_build_object('email', e.email, 'status', 'not_linked')
      WHEN m.n > 1 THEN jsonb_build_object('email', e.email, 'status', 'ambiguous')
      ELSE jsonb_build_object('email', e.email, 'balance_cents', m.balance_cents,
        'status', CASE WHEN m.is_test THEN 'test_contractor' WHEN NOT m.is_active THEN 'inactive' ELSE 'ok' END)
    END), '[]'::jsonb)
  FROM (SELECT DISTINCT lower(btrim(x)) AS email FROM unnest(_emails) x WHERE btrim(x) <> '') e
  CROSS JOIN LATERAL (SELECT count(*) AS n, min(c.balance_cents) AS balance_cents,
      bool_or(c.is_test) AS is_test, bool_and(c.is_active) AS is_active
    FROM public.contractors c WHERE lower(btrim(c.email)) = e.email) m;
$$;

REVOKE ALL ON FUNCTION public.booking_charge(uuid, text, integer, text), public.booking_reverse(uuid, text),
  public.booking_balances(text[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.booking_charge(uuid, text, integer, text), public.booking_reverse(uuid, text),
  public.booking_balances(text[]) TO service_role;
