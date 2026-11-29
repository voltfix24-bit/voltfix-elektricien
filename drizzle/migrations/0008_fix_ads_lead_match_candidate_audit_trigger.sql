DROP TRIGGER IF EXISTS trg_ads_lead_match_candidate_audit ON public.ads_lead_match_candidates;

CREATE OR REPLACE FUNCTION public.ads_lead_match_candidate_guard()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.source_version IS DISTINCT FROM OLD.source_version THEN
    RAISE EXCEPTION 'source_version is immutable';
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.ads_lead_match_candidate_audit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    INSERT INTO public.ads_lead_match_candidate_history (candidate_id, actor_id, old_value, new_value)
    VALUES (NEW.id, COALESCE(NEW.reviewed_by, auth.uid()), to_jsonb(OLD), to_jsonb(NEW));
  ELSIF TG_OP = 'INSERT' THEN
    INSERT INTO public.ads_lead_match_candidate_history (candidate_id, actor_id, old_value, new_value)
    VALUES (NEW.id, COALESCE(NEW.reviewed_by, auth.uid()), NULL, to_jsonb(NEW));
  END IF;
  RETURN NULL;
END;
$$;

CREATE TRIGGER trg_ads_lead_match_candidate_guard
  BEFORE UPDATE ON public.ads_lead_match_candidates
  FOR EACH ROW
  EXECUTE FUNCTION public.ads_lead_match_candidate_guard();

CREATE TRIGGER trg_ads_lead_match_candidate_audit
  AFTER INSERT OR UPDATE ON public.ads_lead_match_candidates
  FOR EACH ROW
  EXECUTE FUNCTION public.ads_lead_match_candidate_audit();