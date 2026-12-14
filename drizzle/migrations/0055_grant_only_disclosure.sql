-- Grant-only disclosure model. Hyphens only.
-- Signed-out visitors read no listing data. Signed-in members read the blind teaser only.
-- Everything else needs private.owns_project or private.has_project_access.
-- The investment mandate gates SENDING a request, never VIEWING.

-- 1a. Teaser and discovery: signed-in members and service role only.
CREATE OR REPLACE FUNCTION public.project_teaser_rows()
 RETURNS TABLE(id uuid, public_ref text, teaser_title text, country_code character, technology technology, project_type project_type, lifecycle_stage lifecycle_stage, capacity_band text, capex_band text, instrument transaction_instrument, min_ticket_band text, min_ticket_sort numeric, offtake_committed_load_pct numeric, transaction_terms_published boolean, created_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
SELECT p.id, p.public_ref::text,
  upper(left(replace(p.technology::text, '_', ' '), 1)) || substr(replace(p.technology::text, '_', ' '), 2) || ', ' || replace(p.project_type::text, '_', ' '),
  p.country_code, p.technology, p.project_type, p.lifecycle_stage,
  CASE WHEN p.capacity_mw IS NULL THEN NULL WHEN p.capacity_mw < 10 THEN 'Under 10 MW' WHEN p.capacity_mw < 25 THEN '10-25 MW' WHEN p.capacity_mw < 50 THEN '25-50 MW' ELSE '50+ MW' END,
  CASE WHEN p.headline_investment IS NULL THEN NULL WHEN p.headline_investment < 15000000 THEN 'Under EUR 15M' WHEN p.headline_investment < 30000000 THEN 'EUR 15-30M' WHEN p.headline_investment < 50000000 THEN 'EUR 30-50M' ELSE 'EUR 50M+' END,
  t.instrument,
  CASE WHEN t.min_ticket IS NULL THEN NULL WHEN t.min_ticket < 1000000 THEN 'Under EUR 1M' WHEN t.min_ticket < 3000000 THEN 'EUR 1-3M' WHEN t.min_ticket < 5000000 THEN 'EUR 3-5M' WHEN t.min_ticket < 10000000 THEN 'EUR 5-10M' ELSE 'EUR 10M and above' END,
  CASE WHEN t.min_ticket IS NULL THEN NULL WHEN t.min_ticket < 1000000 THEN 0::numeric WHEN t.min_ticket < 3000000 THEN 1::numeric WHEN t.min_ticket < 5000000 THEN 2::numeric WHEN t.min_ticket < 10000000 THEN 3::numeric ELSE 4::numeric END,
  CASE WHEN l.project_id IS NULL THEN NULL ELSE round(coalesce(l.contracted_load_pct, 0) + coalesce(l.signed_connection_load_pct, 0)) END,
  t.project_id IS NOT NULL, p.created_at
FROM public.project p LEFT JOIN public.project_transaction t ON t.project_id=p.id LEFT JOIN public.offtake_ladder l ON l.project_id=p.id
WHERE p.visibility='listed'
  -- No rows for signed-out API callers. Service role (news ingest, reminders) and direct
  -- administrative database sessions (never reachable through the API) keep reading.
  AND (auth.uid() IS NOT NULL OR auth.role() = 'service_role' OR session_user IN ('postgres', 'supabase_admin'));
$function$;

CREATE OR REPLACE FUNCTION public.project_discovery_rows()
 RETURNS TABLE(id uuid, public_ref text, teaser_title text, country_code character, technology technology, project_type project_type, lifecycle_stage lifecycle_stage, capacity_band text, capex_band text, instrument transaction_instrument, min_ticket_band text, min_ticket_sort numeric, offtake_committed_load_pct numeric, transaction_terms_published boolean, created_at timestamp with time zone, equity_sought_band text, equity_sought_sort integer, target_close_quarter text, feasibility_complete boolean, public_funding_awarded boolean, new_load_contracted_pct numeric)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
SELECT t.*,CASE WHEN o.equity_sought IS NULL THEN NULL WHEN o.equity_sought<1000000 THEN 'Under EUR 1M' WHEN o.equity_sought<3000000 THEN 'EUR 1-3M' WHEN o.equity_sought<5000000 THEN 'EUR 3-5M' WHEN o.equity_sought<10000000 THEN 'EUR 5-10M' ELSE 'EUR 10M and above' END,CASE WHEN o.equity_sought IS NULL THEN NULL WHEN o.equity_sought<1000000 THEN 0 WHEN o.equity_sought<3000000 THEN 1 WHEN o.equity_sought<5000000 THEN 2 WHEN o.equity_sought<10000000 THEN 3 ELSE 4 END,
CASE WHEN p.submission_published->'answers'->>'targetClose' ~ '^\d{4} Q[1-4]$' THEN p.submission_published->'answers'->>'targetClose' WHEN pr.target_close IS NOT NULL THEN to_char(pr.target_close,'YYYY')||' Q'||extract(quarter FROM pr.target_close)::text ELSE NULL END,
p.submission_published->'answers'->>'studyComplete'='yes',EXISTS(SELECT 1 FROM public.public_funding f JOIN public.financial_summary fs ON fs.id=f.financial_summary_id WHERE fs.project_id=p.id AND f.funding_status='awarded'),l.contracted_load_pct
FROM public.project_teaser_rows() t JOIN public.project p ON p.id=t.id LEFT JOIN public.project_transaction o ON o.project_id=p.id LEFT JOIN public.project_process pr ON pr.project_id=p.id LEFT JOIN public.offtake_ladder l ON l.project_id=p.id
WHERE auth.uid() IS NOT NULL OR auth.role() = 'service_role' OR session_user IN ('postgres', 'supabase_admin');
$function$;

REVOKE ALL ON public.project_teaser, public.project_discovery FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.project_teaser_rows(), public.project_discovery_rows() FROM anon, PUBLIC;
GRANT SELECT ON public.project_teaser, public.project_discovery TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.project_teaser_rows(), public.project_discovery_rows() TO authenticated, service_role;

-- 1b. Grant-only disclosure functions.
CREATE OR REPLACE FUNCTION public.investor_project(_project_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE p public.project; c jsonb;
BEGIN
IF auth.uid() IS NULL OR NOT (private.owns_project(auth.uid(), _project_id) OR private.has_project_access(auth.uid(), _project_id)) THEN
  RAISE EXCEPTION 'Opens when the developer accepts your request' USING ERRCODE='42501';
END IF;
SELECT * INTO p FROM public.project WHERE id=_project_id AND visibility='listed';
IF p.id IS NULL THEN RETURN NULL; END IF;
SELECT jsonb_build_object('min_ticket',min_ticket,'instruments_accepted',instruments_accepted,'require_construction_risk_appetite',require_construction_risk_appetite,'electronic_execution_consent',electronic_execution_consent) INTO c FROM public.listing_access_criteria WHERE project_id=p.id;
RETURN jsonb_build_object('id',p.id,'document',public.investor_document(p.submission_published,false),'exact',true,'criteria',c);
END $function$;

CREATE OR REPLACE FUNCTION public.investor_document_index(_project_id uuid)
 RETURNS TABLE(id uuid, label text, file_type text, created_at timestamp with time zone, access_level document_access)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
SELECT d.id,'Project document '||row_number() OVER(ORDER BY d.created_at,d.id),CASE WHEN d.file_type IN ('pdf','doc','docx','xls','xlsx','csv','ppt','pptx') THEN d.file_type ELSE 'file' END,d.created_at,d.access_level
FROM public.document d JOIN public.project p ON p.id=d.project_id
WHERE d.project_id=_project_id AND p.visibility='listed'
  AND auth.uid() IS NOT NULL
  AND (private.owns_project(auth.uid(), _project_id) OR private.has_project_access(auth.uid(), _project_id));
$function$;

-- Any signed-in member may prepare the banded teaser PDF. Information, identity and the
-- as-of date are returned only to the owner or an accepted investor.
CREATE OR REPLACE FUNCTION public.project_pdf_inputs(_project_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE p public.project; t jsonb; info jsonb; recipient text; entitled boolean;
BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to open this' USING ERRCODE='42501'; END IF;
SELECT * INTO p FROM public.project WHERE id=_project_id AND visibility='listed';
IF p.id IS NULL THEN RAISE EXCEPTION 'Listing unavailable'; END IF;
entitled := private.owns_project(auth.uid(), _project_id) OR private.has_project_access(auth.uid(), _project_id);
SELECT to_jsonb(r) INTO t FROM public.project_teaser_rows() r WHERE r.id=_project_id;
IF entitled THEN info := public.investor_project(_project_id); END IF;
SELECT full_name INTO recipient FROM public.investor_profiles WHERE user_id=auth.uid();
RETURN jsonb_build_object('teaser',t,'information',info,'identity',CASE WHEN entitled THEN public.project_identity(_project_id) END,'recipient',coalesce(nullif(btrim(recipient),''),'Member '||auth.uid()::text),'generatedAt',now(),'asOf',CASE WHEN entitled THEN coalesce(p.financial_as_of,p.technical_as_of) END,'reference',p.id);
END $function$;

-- Accepted investors keep access even when their mandate is later incomplete: the
-- permissive read policies on these tables already require ownership or acceptance.
DROP POLICY IF EXISTS qualified_depth ON public.construction_package;
DROP POLICY IF EXISTS qualified_depth ON public.margin_profile;
DROP POLICY IF EXISTS qualified_depth ON public.project_case;
DROP POLICY IF EXISTS qualified_depth ON public.offtake_ladder;
DROP POLICY IF EXISTS qualified_depth ON public.financial_summary;
DROP POLICY IF EXISTS qualified_depth ON public.sustainability_profile;
DROP POLICY IF EXISTS qualified_depth ON public.project_transaction;
DROP POLICY IF EXISTS qualified_depth ON public.project_process;

-- 1c. The mandate gates sending and re-sending a request, also on the update path.
CREATE OR REPLACE FUNCTION private.enforce_access_request_decision()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE is_owner boolean;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;
  is_owner := private.owns_project(auth.uid(), NEW.project_id);

  IF TG_OP = 'INSERT' THEN
    IF NOT is_owner THEN
      IF NOT public.is_qualified_investor() THEN
        RAISE EXCEPTION 'Complete your investment mandate to send a request' USING ERRCODE='42501';
      END IF;
      NEW.state := 'pending';
      NEW.status := 'requested';
      NEW.scope_granted := NULL;
      NEW.decided_at := NULL;
      NEW.decided_by := NULL;
      NEW.decision_note := NULL;
      NEW.decline_reason := NULL;
      NEW.nda_effective_at := NULL;
      NEW.introduction_logged_at := NULL;
      NEW.fee_tail_expires_at := NULL;
      NEW.reopen_allowed_at := NULL;
      NEW.developer_question := NULL;
      NEW.developer_question_at := NULL;
    END IF;
    RETURN NEW;
  END IF;

  IF NOT is_owner THEN
    IF NEW.state NOT IN ('pending', 'withdrawn') THEN
      RAISE EXCEPTION 'Only the project owner can decide an access request';
    END IF;
    IF NEW.status NOT IN ('requested', 'withdrawn') THEN
      RAISE EXCEPTION 'Only the project owner can decide an access request';
    END IF;
    IF NEW.state = 'pending' AND OLD.state IS DISTINCT FROM 'pending' AND NOT public.is_qualified_investor() THEN
      RAISE EXCEPTION 'Complete your investment mandate to send a request' USING ERRCODE='42501';
    END IF;
    NEW.scope_granted := OLD.scope_granted;
    NEW.decided_by := OLD.decided_by;
    NEW.decision_note := OLD.decision_note;
    NEW.decline_reason := OLD.decline_reason;
    NEW.nda_effective_at := OLD.nda_effective_at;
    NEW.introduction_logged_at := OLD.introduction_logged_at;
    NEW.fee_tail_expires_at := OLD.fee_tail_expires_at;
    NEW.reopen_allowed_at := OLD.reopen_allowed_at;
    NEW.developer_question := OLD.developer_question;
    NEW.developer_question_at := OLD.developer_question_at;
    NEW.investor_user_id := OLD.investor_user_id;
    NEW.project_id := OLD.project_id;
  ELSE
    NEW.decided_by := auth.uid();
  END IF;
  RETURN NEW;
END $function$;

-- 1d. News to project links: no direct column read; a filtered lookup instead.
REVOKE SELECT ON public.news_item FROM anon, PUBLIC, authenticated;
GRANT SELECT (id, source_id, url, title, title_en, summary, why_it_matters, language, publisher, image_url, published_at, category, country_codes, technologies, deal_value_eur, counterparties, relevance, enriched, hidden, created_at) ON public.news_item TO authenticated;

CREATE OR REPLACE FUNCTION public.news_project_links(_news_ids uuid[] DEFAULT NULL, _project_id uuid DEFAULT NULL)
 RETURNS TABLE(news_item_id uuid, project_id uuid)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
SELECT n.id, pid
FROM public.news_item n CROSS JOIN LATERAL unnest(n.related_project_ids) AS pid
WHERE auth.uid() IS NOT NULL AND NOT n.hidden
  AND (_news_ids IS NOT NULL OR _project_id IS NOT NULL)
  AND (_news_ids IS NULL OR n.id = ANY(_news_ids))
  AND (_project_id IS NULL OR pid = _project_id)
  AND (private.owns_project(auth.uid(), pid) OR private.has_project_access(auth.uid(), pid));
$function$;
REVOKE ALL ON FUNCTION public.news_project_links(uuid[], uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.news_project_links(uuid[], uuid) TO authenticated, service_role;

-- 2e. Publishing no longer needs the pre-acceptance disclosure consent. The columns stay;
-- the consent timestamp is only stamped when a consent answer is actually present.
DO $do$
DECLARE def text; patched text;
BEGIN
  SELECT pg_get_functiondef('public.save_stage_listing(jsonb,jsonb,uuid,boolean,integer)'::regprocedure) INTO def;
  patched := regexp_replace(def, $r$IF a->>'investorPreviewConsent'[^;]*;\s*END IF;$r$, '');
  IF patched = def THEN RAISE EXCEPTION 'save_stage_listing consent check not found'; END IF;
  def := patched;
  patched := replace(def, 'disclosure_preview_consent_at=now()', $r$disclosure_preview_consent_at=CASE WHEN a->>'investorPreviewConsent'='yes' THEN now() ELSE disclosure_preview_consent_at END$r$);
  IF patched = def THEN RAISE EXCEPTION 'save_stage_listing consent stamp not found'; END IF;
  EXECUTE patched;
END $do$;