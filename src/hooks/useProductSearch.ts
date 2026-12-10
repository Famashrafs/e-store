import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import {
  activeFilterCount,
  clearFilters,
  parseSearchParams,
  toApiQuery,
  toSearchParams,
  type ProductSearchState,
} from "../lib/productSearch";

export interface ProductSearchApi {
  search: ProductSearchState;
  /** Merge a patch into the URL state. Every change is a history entry. */
  setSearch: (patch: Partial<ProductSearchState>) => void;
  toggleBrand: (brand: string) => void;
  resetFilters: () => void;
  activeCount: number;
  /** Encoded query string for `GET /api/products`. */
  query: string;
}

export function useProductSearch(): ProductSearchApi {
  const [params, setParams] = useSearchParams();
  const search = useMemo(() => parseSearchParams(params), [params]);
  const query = useMemo(() => toApiQuery(search), [search]);

  const setSearch = useCallback(
    (patch: Partial<ProductSearchState>) => {
      setParams(toSearchParams({ ...search, ...patch }));
    },
    [search, setParams]
  );

  const toggleBrand = useCallback(
    (brand: string) => {
      const brands = search.brands.includes(brand)
        ? search.brands.filter((current) => current !== brand)
        : [...search.brands, brand];

      setSearch({ brands });
    },
    [search.brands, setSearch]
  );

  const resetFilters = useCallback(() => {
    setParams(toSearchParams(clearFilters(search)));
  }, [search, setParams]);

  return {
    search,
    setSearch,
    toggleBrand,
    resetFilters,
    activeCount: activeFilterCount(search),
    query,
  };
}
