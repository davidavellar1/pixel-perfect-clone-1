-- Payment model and asset and pipe condition, stored on public.project.
-- No rating, score or pipe dimension: both were considered and left out on purpose.
CREATE TYPE public.payment_model AS ENUM ('availability','user_driven','direct_user');

ALTER TABLE public.project
  ADD COLUMN payment_model public.payment_model,
  ADD COLUMN network_mean_age_years smallint CHECK (network_mean_age_years >= 0),
  ADD COLUMN predominant_pipe_type text CHECK (length(predominant_pipe_type) <= 120),
  ADD COLUMN condition_survey text CHECK (length(condition_survey) <= 300);

COMMENT ON COLUMN public.project.payment_model IS 'Developer-stated. Who pays, and therefore who carries demand risk. Asked from feasibility onward.';
COMMENT ON COLUMN public.project.network_mean_age_years IS 'Developer-stated weighted mean age of the network in years. Not applicable to greenfield projects.';
COMMENT ON COLUMN public.project.predominant_pipe_type IS 'Developer-stated predominant pipe type. Not applicable to greenfield projects.';
COMMENT ON COLUMN public.project.condition_survey IS 'Developer-stated survey method, date and who carried it out. Not applicable to greenfield projects.';

-- save_stage_listing: require the payment model from feasibility onward and write the four
-- columns only when the answers object carries the key (the 0058 guard). Every other
-- statement of the function is left byte for byte as it is.
DO $do$
DECLARE def text; step1 text; patched text;
BEGIN
  SELECT pg_get_functiondef('public.save_stage_listing(jsonb,jsonb,uuid,boolean,integer)'::regprocedure) INTO def;
  step1 := replace(def,
    $r$required:=required||ARRAY['revenueModel','regulated'];$r$,
    $r$required:=required||ARRAY['revenueModel','regulated','payment_model'];$r$);
  IF step1 = def THEN RAISE EXCEPTION 'save_stage_listing required list not found'; END IF;
  patched := replace(step1,
    $r$submission_published=_document,submission_draft=NULL,submission_revision=submission_revision+1,visibility='listed' WHERE id=pid$r$,
    $r$payment_model=CASE WHEN a ? 'payment_model' THEN nullif(a->>'payment_model','')::public.payment_model ELSE payment_model END,network_mean_age_years=CASE WHEN a ? 'network_mean_age_years' THEN nullif(a->>'network_mean_age_years','')::smallint ELSE network_mean_age_years END,predominant_pipe_type=CASE WHEN a ? 'predominant_pipe_type' THEN nullif(a->>'predominant_pipe_type','') ELSE predominant_pipe_type END,condition_survey=CASE WHEN a ? 'condition_survey' THEN nullif(a->>'condition_survey','') ELSE condition_survey END,submission_published=_document,submission_draft=NULL,submission_revision=submission_revision+1,visibility='listed' WHERE id=pid$r$);
  IF patched = step1 THEN RAISE EXCEPTION 'save_stage_listing project write not found'; END IF;
  EXECUTE patched;
END $do$;