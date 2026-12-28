-- Keep funding_programme.institution_id in step with administering_body on every write, so a
-- programme added or re-attributed after the seed still resolves to exactly one institution.
-- Same slug, kind and country rules as the seed in 0059. No string is merged, split or rewritten.
CREATE FUNCTION private.link_funding_programme_institution() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE found uuid; base text;
BEGIN
  IF NEW.administering_body IS NULL THEN NEW.institution_id := NULL; RETURN NEW; END IF;
  SELECT i.id INTO found FROM public.institution i WHERE i.name = NEW.administering_body ORDER BY i.created_at LIMIT 1;
  IF found IS NULL THEN
    base := trim(both '-' from regexp_replace(lower(translate(NEW.administering_body, 'śŚäÄöÖüÜßéÉèêàçøåłńóąćęźżô', 'sSaAoOuUseEeeacoalnoacezzo')), '[^a-z0-9]+', '-', 'g'));
    IF base = '' OR EXISTS (SELECT 1 FROM public.institution i WHERE i.slug = base) THEN
      base := trim(both '-' from base || '-' || left(gen_random_uuid()::text, 8));
    END IF;
    INSERT INTO public.institution (slug, name, country_code, kind)
    VALUES (
      base,
      NEW.administering_body,
      CASE WHEN cardinality(NEW.country_codes) = 1 THEN NEW.country_codes[1] END,
      CASE NEW.level WHEN 'eu' THEN 'eu_body' WHEN 'ifi' THEN 'multilateral' WHEN 'regional' THEN 'regional_body' ELSE 'national_fund' END::public.institution_kind
    )
    RETURNING id INTO found;
  END IF;
  NEW.institution_id := found;
  RETURN NEW;
END $function$;
REVOKE ALL ON FUNCTION private.link_funding_programme_institution() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER funding_programme_link_institution
  BEFORE INSERT OR UPDATE OF administering_body ON public.funding_programme
  FOR EACH ROW EXECUTE FUNCTION private.link_funding_programme_institution();

UPDATE public.funding_programme p SET institution_id = i.id FROM public.institution i
WHERE p.institution_id IS NULL AND i.name = p.administering_body;