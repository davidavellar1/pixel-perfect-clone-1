import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { annualCarbon, carbonMissingInputs, parseMix } from "@/lib/carbon";
import { countryFactor } from "@/lib/countryProfile";
import { parseDocument } from "@/lib/submission/serializer";
import { useCountryLibrary } from "@/hooks/useCountryProfile";
import type { ProjectCarbon } from "@/lib/portfolio";
import type { Json } from "@/integrations/supabase/types";

type Row = { id: string; country_code: string; submission_published: Json | null };

/**
 * Annual emissions per project, from the developer-stated output and design mix with country
 * factors from the platform library. Project rows open only to the owner or an accepted investor,
 * so other projects have no entry. A missing factor gives an absence, never a default.
 */
export function usePortfolioCarbon(projectIds: string[]) {
  const key = [...new Set(projectIds)].sort().join(",");
  const library = useCountryLibrary();
  const [state, setState] = useState<{ key: string; rows: Row[] }>({ key: "", rows: [] });
  useEffect(() => {
    const ids = key ? key.split(",") : [];
    if (!ids.length) { setState({ key, rows: [] }); return; }
    let active = true;
    void supabase.from("project").select("id,country_code,submission_published").in("id", ids).then(({ data, error }) => {
      if (error) console.error("Portfolio emissions inputs failed", error);
      if (active) setState({ key, rows: data ?? [] });
    });
    return () => { active = false; };
  }, [key]);
  const loading = state.key !== key || library === null;
  const byProject = useMemo(() => {
    const map = new Map<string, ProjectCarbon>();
    if (loading) return map;
    for (const row of state.rows) {
      const document = parseDocument(row.submission_published);
      const stated = Number(document?.answers["designHeat"] || document?.answers["existingHeat"] || NaN);
      const output = Number.isFinite(stated) ? stated : null;
      const mix = parseMix(document?.rows["designMix"]);
      const profile = library?.get(row.country_code) ?? library?.get(row.country_code.trim()) ?? null;
      const factors = { gridKgPerMwh: countryFactor(profile, "grid_emission_factor_kg_mwh"), counterfactualKgPerMwh: countryFactor(profile, "counterfactual_emission_factor_kg_mwh") };
      map.set(row.id, { carbon: annualCarbon(output, mix, factors), missing: carbonMissingInputs(output, mix, factors) });
    }
    return map;
  }, [loading, state.rows, library]);
  return { byProject, loading };
}
