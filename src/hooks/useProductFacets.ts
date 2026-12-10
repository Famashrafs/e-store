import { useCallback, useEffect, useState } from "react";
import type { ProductFacets } from "../types";
import { fetchProductFacets } from "../api/client";

export interface FacetsResult {
  facets: ProductFacets | null;
  error: string | null;
  reload: () => void;
}

/** Brands and the price range, straight from the catalog. */
export function useProductFacets(): FacetsResult {
  const [facets, setFacets] = useState<ProductFacets | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    setError(null);

    fetchProductFacets()
      .then((result) => {
        if (!cancelled) {
          setFacets(result);
        }
      })
      .catch((caught: unknown) => {
        if (!cancelled) {
          setError(
            caught instanceof Error ? caught.message : "Failed to load filters"
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const reload = useCallback(() => setAttempt((value) => value + 1), []);

  return { facets, error, reload };
}
