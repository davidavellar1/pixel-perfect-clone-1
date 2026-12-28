-- 1. Slugs. The seed's translate() list in 0059 had no entry for 'ô', which is the only
-- accented character it dropped; the one institution it affected is set here by name, so a
-- fresh run of the chain and the live database end at the same value.
UPDATE public.institution SET slug = 'banque-des-territoires-caisse-des-depots'
WHERE name = 'Banque des Territoires (Caisse des Dépôts)' AND slug IS DISTINCT FROM 'banque-des-territoires-caisse-des-depots';

-- 2. Merges. A merged body's original string is kept as an alias of the keeper, because every
-- catalogue write sets administering_body again and the linking trigger would otherwise
-- recreate the merged institution. funding_programme.administering_body is not changed.
ALTER TABLE public.institution ADD COLUMN aliases text[] NOT NULL DEFAULT '{}';
COMMENT ON COLUMN public.institution.aliases IS 'Other administering_body strings that name this same institution. A programme carrying one of them links here.';

CREATE OR REPLACE FUNCTION private.link_funding_programme_institution() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE found uuid; base text;
BEGIN
  IF NEW.administering_body IS NULL THEN NEW.institution_id := NULL; RETURN NEW; END IF;
  SELECT i.id INTO found FROM public.institution i
  WHERE i.name = NEW.administering_body OR NEW.administering_body = ANY(i.aliases)
  ORDER BY (i.name = NEW.administering_body) DESC, i.created_at LIMIT 1;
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

UPDATE public.institution k SET aliases = k.aliases || m.merged
FROM (VALUES
  ('CINEA', 'CINEA / European Commission'),
  ('Energistyrelsen', 'Energistyrelsen (Danish Energy Agency)'),
  ('RVO (Netherlands Enterprise Agency)', 'RVO (Netherlands Enterprise Agency) / Belastingdienst')
) AS m(keeper, merged)
WHERE k.name = m.keeper AND NOT (m.merged = ANY(k.aliases));

UPDATE public.funding_programme p SET institution_id = k.id
FROM public.institution k, public.institution gone
WHERE gone.id = p.institution_id AND gone.name = ANY(k.aliases);

DELETE FROM public.institution gone
WHERE gone.name IN ('CINEA / European Commission', 'Energistyrelsen (Danish Energy Agency)', 'RVO (Netherlands Enterprise Agency) / Belastingdienst')
  AND NOT EXISTS (SELECT 1 FROM public.funding_programme p WHERE p.institution_id = gone.id);

-- 3. Kinds that level could not express.
UPDATE public.institution SET kind = 'promotional_bank' WHERE name IN ('KfW', 'KommuneKredit');
UPDATE public.institution SET kind = 'ministry' WHERE name = 'DGFiP (French tax administration)';

-- 4. Descriptions, for these institutions only.
UPDATE public.institution i SET description = v.description
FROM (VALUES
  ('CINEA', 'Executive agency managing EU energy and climate funding programmes on behalf of the Commission.'),
  ('EIB', 'Assesses every Modernisation Fund investment and confirms whether priority status is justified. Also lends directly to district heating.'),
  ('CEB', 'Council of Europe Development Bank. Lends for social infrastructure, including municipal energy.'),
  ('KfW', 'German promotional bank. Long-tenor fixed-rate lending for network capex, routed through the applicant''s own bank.'),
  ('BAFA', 'Federal Office for Economic Affairs and Export Control. The application body for the federal efficient heat networks scheme, BEW.'),
  ('NFOŚiGW', 'National Fund for Environmental Protection and Water Management. Awards FEnIKS cohesion money and Poland''s Modernisation Fund programmes.'),
  ('Energistyrelsen', 'Danish Energy Agency. Administers the national heat pools, including the district heating roll-out pool.'),
  ('ADEME', 'French agency for ecological transition. Runs the Fonds Chaleur for renewable heat and heat networks.'),
  ('RVO (Netherlands Enterprise Agency)', 'Netherlands Enterprise Agency. Administers national energy and sustainability schemes on behalf of the ministry.'),
  ('KommuneKredit', 'Danish municipal lender, owned by the municipalities and regions, funding local infrastructure including district heating.')
) AS v(name, description)
WHERE i.name = v.name;

-- 5. Assertions. Any failure rolls the whole migration back.
DO $do$
BEGIN
  IF EXISTS (SELECT 1 FROM public.funding_programme WHERE institution_id IS NULL) THEN RAISE EXCEPTION 'a programme is left unlinked'; END IF;
  IF EXISTS (SELECT 1 FROM public.institution GROUP BY slug HAVING count(*) > 1) THEN RAISE EXCEPTION 'a slug is duplicated'; END IF;
  IF EXISTS (SELECT 1 FROM public.institution WHERE name IN ('CINEA / European Commission', 'Energistyrelsen (Danish Energy Agency)', 'RVO (Netherlands Enterprise Agency) / Belastingdienst')) THEN RAISE EXCEPTION 'a merged institution is still present'; END IF;
  IF (SELECT count(*) FROM public.institution) <> (SELECT count(DISTINCT administering_body) FROM public.funding_programme) - 3 THEN RAISE EXCEPTION 'the institution count did not drop by exactly three'; END IF;
  IF EXISTS (SELECT 1 FROM public.funding_programme p JOIN public.institution i ON i.id = p.institution_id WHERE i.name <> p.administering_body AND NOT (p.administering_body = ANY(i.aliases))) THEN RAISE EXCEPTION 'a programme is linked to an institution that does not carry its string'; END IF;
END $do$;