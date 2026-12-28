CREATE TYPE public.institution_kind AS ENUM ('eu_body', 'multilateral', 'promotional_bank', 'national_fund', 'ministry', 'regional_body');

CREATE TABLE public.institution (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  name text NOT NULL,
  short_name text,
  country_code text,
  kind public.institution_kind NOT NULL,
  website text CHECK (website IS NULL OR website ~ '^https://'),
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE public.institution IS 'Awarding bodies of the funding catalogue. Seeded one per distinct funding_programme.administering_body, which stays the source of truth for comparison.';

GRANT SELECT ON public.institution TO authenticated, service_role;
ALTER TABLE public.institution ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER institution_updated_at BEFORE UPDATE ON public.institution FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.funding_programme ADD COLUMN institution_id uuid REFERENCES public.institution(id);
CREATE INDEX funding_programme_institution_id_idx ON public.funding_programme (institution_id);

-- Same role and same condition as funding_programme_read, applied through the programmes an
-- institution awards (the form funding_call_read already uses for a child of the catalogue).
CREATE POLICY institution_read ON public.institution FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.funding_programme p WHERE p.institution_id = institution.id AND p.status <> 'discontinued'::text));

-- Seed: one institution per distinct administering_body. No string is merged, split or rewritten.
INSERT INTO public.institution (slug, name, country_code, kind)
SELECT
  trim(both '-' from regexp_replace(lower(translate(b.administering_body, 'śŚäÄöÖüÜßéÉèêàçøåłńóąćęźż', 'sSaAoOuUseEeeacoalnoacezz')), '[^a-z0-9]+', '-', 'g')),
  b.administering_body,
  CASE WHEN b.single_country AND b.countries = 1 THEN b.only_country END,
  CASE b.level WHEN 'eu' THEN 'eu_body' WHEN 'ifi' THEN 'multilateral' WHEN 'regional' THEN 'regional_body' ELSE 'national_fund' END::public.institution_kind
FROM (
  SELECT p.administering_body,
         min(p.level) AS level,
         bool_and(cardinality(p.country_codes) = 1) AS single_country,
         (SELECT count(DISTINCT c) FROM public.funding_programme q, unnest(q.country_codes) c WHERE q.administering_body = p.administering_body) AS countries,
         (SELECT min(c) FROM public.funding_programme q, unnest(q.country_codes) c WHERE q.administering_body = p.administering_body) AS only_country
  FROM public.funding_programme p
  GROUP BY p.administering_body
) b;

UPDATE public.funding_programme p SET institution_id = i.id FROM public.institution i WHERE i.name = p.administering_body;

UPDATE public.institution i SET website = v.website, short_name = v.short_name
FROM (VALUES
  ('CINEA', 'https://cinea.ec.europa.eu', 'CINEA'),
  ('EIB', 'https://www.eib.org', 'EIB'),
  ('KfW', 'https://www.kfw.de', 'KfW'),
  ('BAFA', 'https://www.bafa.de', 'BAFA'),
  ('NFOŚiGW', 'https://www.gov.pl/web/nfosigw', 'NFOŚiGW'),
  ('Energistyrelsen', 'https://ens.dk', 'DEA'),
  ('CEB', 'https://coebank.org', 'CEB'),
  ('ADEME', 'https://www.ademe.fr', 'ADEME'),
  ('RVO (Netherlands Enterprise Agency)', 'https://www.rvo.nl', 'RVO')
) AS v(name, website, short_name)
WHERE i.name = v.name;

UPDATE public.institution SET website = 'https://www.nrwbank.de', short_name = 'NRW.BANK' WHERE name LIKE '%NRW.BANK%';