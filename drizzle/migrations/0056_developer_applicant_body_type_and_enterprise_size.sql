CREATE TYPE public.applicant_body_type AS ENUM ('municipality', 'municipal_utility', 'public_body', 'private_developer', 'cooperative', 'financial_intermediary');
CREATE TYPE public.enterprise_size AS ENUM ('sme', 'large', 'not_applicable');
ALTER TABLE public.developer_profiles
  ADD COLUMN applicant_body_type public.applicant_body_type,
  ADD COLUMN enterprise_size public.enterprise_size;
COMMENT ON COLUMN public.developer_profiles.enterprise_size IS 'Self-declared against the EU SME definition. Not verified by the platform.';