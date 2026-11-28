CREATE OR REPLACE FUNCTION public.guard_mandate_reviewed_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.mandate_reviewed_at IS NOT NULL THEN NEW.mandate_reviewed_at := now(); END IF;
  ELSE
    IF NEW.mandate_reviewed_at IS DISTINCT FROM OLD.mandate_reviewed_at THEN
      IF NEW.mandate_reviewed_at IS NULL THEN
        NEW.mandate_reviewed_at := OLD.mandate_reviewed_at;
      ELSE
        NEW.mandate_reviewed_at := now();
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS guard_mandate_reviewed_at ON public.investor_profiles;
CREATE TRIGGER guard_mandate_reviewed_at BEFORE INSERT OR UPDATE ON public.investor_profiles
FOR EACH ROW EXECUTE FUNCTION public.guard_mandate_reviewed_at();