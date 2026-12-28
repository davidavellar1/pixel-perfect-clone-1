-- save_stage_listing: write dsra_months only when the answers object carries the key, so a save
-- that never asked the question keeps the stored value. Store the base case minimum DSCR under
-- the same guard. Every other statement of the function is left byte for byte as it is.
DO $do$
DECLARE def text; patched text;
BEGIN
  SELECT pg_get_functiondef('public.save_stage_listing(jsonb,jsonb,uuid,boolean,integer)'::regprocedure) INTO def;
  patched := replace(def,
    $r$INSERT INTO public.financial_summary(project_id,currency,capex,dsra_months) VALUES(pid,'EUR',(a->>'capex')::numeric,nullif(a->>'dsra_months','')::smallint) ON CONFLICT(project_id) DO UPDATE SET capex=excluded.capex,dsra_months=excluded.dsra_months RETURNING id INTO fin;$r$,
    $r$INSERT INTO public.financial_summary AS cur(project_id,currency,capex,dsra_months) VALUES(pid,'EUR',(a->>'capex')::numeric,nullif(a->>'dsra_months','')::smallint) ON CONFLICT(project_id) DO UPDATE SET capex=excluded.capex,dsra_months=CASE WHEN a ? 'dsra_months' THEN excluded.dsra_months ELSE cur.dsra_months END RETURNING id INTO fin;
 IF a ? 'min_dscr' THEN INSERT INTO public.project_case(project_id,name,min_dscr) VALUES(pid,'base',nullif(a->>'min_dscr','')::numeric) ON CONFLICT(project_id,name) DO UPDATE SET min_dscr=excluded.min_dscr; END IF;$r$);
  IF patched = def THEN RAISE EXCEPTION 'save_stage_listing financial_summary write not found'; END IF;
  EXECUTE patched;
END $do$;