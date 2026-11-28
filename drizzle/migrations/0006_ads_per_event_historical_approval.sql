ALTER TABLE public.ads_conversion_outbox
  ADD COLUMN IF NOT EXISTS historical_export_approved_at timestamptz;

COMMENT ON COLUMN public.ads_conversion_outbox.historical_export_approved_at IS
  'Expliciete eigenaarsgoedkeuring voor deze ene historische conversiegebeurtenis; nooit automatisch aanvullen.';

CREATE OR REPLACE FUNCTION public.ads_claim_v2(p_id uuid, p_attempts integer, p_status text, p_action text, p_next_attempt timestamp with time zone)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE o ads_conversion_outbox; l leads; s ad_consent_subjects_v2; h text;
  floor_at timestamptz; started text; reason text; source_type text;
BEGIN
  SELECT l0.consent_visitor_hash INTO h FROM leads l0 JOIN ads_conversion_outbox o0 ON o0.lead_id = l0.id WHERE o0.id = p_id;
  SELECT * INTO s FROM ad_consent_subjects_v2 WHERE visitor_hash = h FOR UPDATE;
  SELECT l0.* INTO l FROM leads l0 JOIN ads_conversion_outbox o0 ON o0.lead_id = l0.id WHERE o0.id = p_id FOR UPDATE OF l0;
  SELECT * INTO o FROM ads_conversion_outbox WHERE id = p_id FOR UPDATE;
  IF NOT FOUND OR o.status NOT IN ('pending','failed_temporary') OR o.status <> p_status OR
     o.attempts <> p_attempts OR o.attempts >= 6 OR o.next_attempt_at > now() THEN
    RETURN '{"claimed":false,"reason":"changed"}'::jsonb;
  END IF;
  IF l.consent_visitor_hash IS DISTINCT FROM h OR h IS NULL OR s.visitor_hash IS NULL OR
     s.ad_user_data IS DISTINCT FROM 'granted' OR s.ad_storage IS DISTINCT FROM 'granted' THEN
    reason := 'blocked_consent';
  ELSIF o.payload_frozen_at IS NOT NULL AND o.consent_visitor_hash IS DISTINCT FROM h THEN
    reason := 'blocked_consent';
  ELSIF coalesce(l.is_test,false) OR o.is_test THEN reason := 'skipped_test';
  ELSIF l.ad_click_evidence IS NULL OR l.ad_click_evidence NOT IN ('form','whatsapp_ref','click_id','owner_confirmed') THEN reason := 'no_evidence';
  ELSIF coalesce(o.gclid,o.gbraid,o.wbraid) IS NULL THEN reason := 'skipped_no_click';
  ELSIF (o.phase = 'request_qualified' AND (l.qualified_at IS NULL OR l.disqualified_at IS NOT NULL)) OR
        (o.phase = 'job_accepted' AND l.claimed_at IS NULL) OR
        (o.phase = 'job_completed' AND (l.outcome IS DISTINCT FROM 'done' OR l.outcome_at IS NULL)) OR
        o.phase NOT IN ('request_received','request_qualified','job_accepted','job_completed') THEN reason := 'phase_reverted';
  ELSIF p_action IS NULL OR p_action IN ('','unconfigured') THEN reason := 'config_missing';
  ELSIF o.payload_frozen_at IS NOT NULL AND o.conversion_action_id IS DISTINCT FROM p_action THEN reason := 'destination_changed';
  END IF;
  SELECT backfill_start_at INTO floor_at FROM ads_migration_policy WHERE id = 1 FOR SHARE;
  IF floor_at IS NULL THEN
    SELECT cursor_value INTO started FROM ads_worker_checkpoint WHERE name = 'ads_measurement_start' FOR SHARE;
    floor_at := greatest(now() - interval '30 days', coalesce(started::timestamptz, now()));
  END IF;
  IF (o.event_time < floor_at AND o.historical_export_approved_at IS NULL)
     OR o.event_time < now() - interval '90 days'
     OR EXISTS (SELECT 1 FROM ads_conversion_outbox WHERE lead_id = o.lead_id AND account_id = o.account_id AND legacy_import) THEN
    reason := 'skipped_historical';
  END IF;
  IF reason IS NOT NULL THEN
    UPDATE ads_conversion_outbox SET status = reason, last_error = 'Niet vrijgegeven door de laatste databasecontrole.' WHERE id = p_id;
    RETURN jsonb_build_object('claimed', false, 'reason', reason);
  END IF;
  source_type := CASE
    WHEN lower(coalesce(l.source,'')) ~ '(phone|telefo|bel)' THEN 'PHONE'
    WHEN lower(coalesce(l.source,'')) ~ '(whatsapp|message|chat)' THEN 'MESSAGE'
    WHEN lower(coalesce(l.source,'')) ~ '(website|form|web|booking)' THEN 'WEB' ELSE 'OTHER' END;
  PERFORM set_config('voltfix.ads_claim_v2', 'on', true);
  UPDATE ads_conversion_outbox SET status = 'in_flight', attempts = attempts + 1,
    inflight_since = now(), last_attempt_at = now(), next_attempt_at = p_next_attempt,
    conversion_action_id = CASE WHEN payload_frozen_at IS NULL THEN p_action ELSE conversion_action_id END,
    event_source = CASE WHEN payload_frozen_at IS NULL THEN source_type ELSE event_source END,
    currency = coalesce(currency,'EUR'), payload_frozen_at = coalesce(payload_frozen_at, now()),
    consent_visitor_hash = h, consent_seq = s.seq, consent_ad_user_data = 'granted'
    WHERE id = p_id RETURNING * INTO o;
  RETURN jsonb_build_object('claimed', true, 'row', to_jsonb(o));
END $function$;