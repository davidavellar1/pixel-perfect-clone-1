CREATE OR REPLACE FUNCTION public.notify_stage_followers()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE teaser text; ref text; BEGIN
SELECT t.teaser_title,t.public_ref INTO teaser,ref FROM public.project_teaser t WHERE t.id=NEW.project_id;
INSERT INTO public.notification(user_id,kind,title,body,link,project_id,dedupe_key)
SELECT w.user_id,'project_stage_promoted','A followed project advanced',coalesce(teaser,'A listing')||' moved from '||NEW.from_stage::text||' to '||NEW.to_stage::text||'. Developer-stated.',CASE WHEN ref IS NULL THEN '/app/opportunities' ELSE '/app/projects/'||ref END,NEW.project_id,'stage_follow:'||NEW.id||':'||w.user_id FROM public.watchlist_item w WHERE w.project_id=NEW.project_id ON CONFLICT(dedupe_key) DO NOTHING;
RETURN NEW; END $function$;

ALTER TABLE public.risk ALTER COLUMN severity DROP DEFAULT;
ALTER TABLE public.risk ALTER COLUMN severity DROP NOT NULL;
UPDATE public.risk SET severity = NULL WHERE severity IS NOT NULL;
COMMENT ON COLUMN public.risk.severity IS 'DEPRECATED: no risk scoring; not collected or written';

DO $do$
DECLARE d text;
BEGIN
  d := pg_get_functiondef('public.publish_project(jsonb)'::regprocedure);
  d := replace(d, 'insert into public.risk (project_id,category,severity,description,mitigation) values (v_project_id,v_row->>''category'',(v_row->>''severity'')::risk_severity,v_row->>''description'',v_row->>''mitigation'');',
                  'insert into public.risk (project_id,category,description,mitigation) values (v_project_id,v_row->>''category'',v_row->>''description'',v_row->>''mitigation'');');
  IF position('severity' in d) > 0 THEN RAISE EXCEPTION 'publish_project still references severity'; END IF;
  EXECUTE d;
END $do$;

UPDATE public.news_source SET poll_interval_minutes = 360 WHERE kind = 'gdelt' AND poll_interval_minutes < 360;

CREATE OR REPLACE FUNCTION private.queue_news_fetch(p_slug text)
RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, private, net AS $$
declare s public.news_source; rid bigint; wait_mins int;
begin
  select * into s from public.news_source where slug = p_slug and active;
  if not found then return null; end if;
  wait_mins := s.poll_interval_minutes;
  if coalesce(s.last_error,'') like 'HTTP 429%' then
    wait_mins := least(s.poll_interval_minutes * power(2, least(s.consecutive_failures, 3))::int, 2880);
  end if;
  if s.last_polled_at is not null and s.last_polled_at > now() - make_interval(mins => wait_mins) then
    return null;
  end if;
  if exists (select 1 from public.news_fetch f where f.source_id = s.id and f.requested_at > now() - interval '2 hours') then
    return null;
  end if;
  rid := net.http_get(url := s.url, timeout_milliseconds := 30000);
  insert into public.news_fetch (request_id, source_id) values (rid, s.id);
  return rid;
end $$;
REVOKE ALL ON FUNCTION private.queue_news_fetch(text) FROM public, anon, authenticated;