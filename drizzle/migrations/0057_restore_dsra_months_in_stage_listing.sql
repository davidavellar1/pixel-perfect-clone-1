COMMENT ON COLUMN public.financial_summary.dsra_months IS 'Debt service reserve account, in months of debt service. Collected from development stage onward. Developer-stated.';

-- Extend only the financial_summary write of save_stage_listing so it carries dsra_months.
-- Every other statement of the function is left byte for byte as it is.
DO $do$
DECLARE def text; patched text;
BEGIN
  SELECT pg_get_functiondef('public.save_stage_listing(jsonb,jsonb,uuid,boolean,integer)'::regprocedure) INTO def;
  patched := replace(def,
    $r$INSERT INTO public.financial_summary(project_id,currency,capex) VALUES(pid,'EUR',(a->>'capex')::numeric) ON CONFLICT(project_id) DO UPDATE SET capex=excluded.capex RETURNING id INTO fin;$r$,
    $r$INSERT INTO public.financial_summary(project_id,currency,capex,dsra_months) VALUES(pid,'EUR',(a->>'capex')::numeric,nullif(a->>'dsra_months','')::smallint) ON CONFLICT(project_id) DO UPDATE SET capex=excluded.capex,dsra_months=excluded.dsra_months RETURNING id INTO fin;$r$);
  IF patched = def THEN RAISE EXCEPTION 'save_stage_listing financial_summary write not found'; END IF;
  EXECUTE patched;
END $do$;