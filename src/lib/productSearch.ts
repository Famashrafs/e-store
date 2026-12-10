import { CATEGORY_IDS, PRODUCT_SORTS } from "../types";
import type { CategoryId, ProductSort } from "../types";

/**
 * The shop's whole UI state. It lives in the URL, so a filtered view can be
 * linked, bookmarked, and walked back and forward with the browser buttons.
 */
export interface ProductSearchState {
  q: string;
  category: CategoryId | null;
  brands: string[];
  minPrice: number | null;
  maxPrice: number | null;
  inStock: boolean;
  onSale: boolean;
  minRating: number | null;
  sort: ProductSort;
}

export const DEFAULT_SEARCH: ProductSearchState = {
  q: "",
  category: null,
  brands: [],
  minPrice: null,
  maxPrice: null,
  inStock: false,
  onSale: false,
  minRating: null,
  sort: "featured",
};

export const SORT_LABELS: Record<ProductSort, string> = {
  featured: "Featured",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
  rating: "Top rated",
  name: "Name: A to Z",
};

export const RATING_FILTERS = [4, 3, 2];

const MAX_QUERY_LENGTH = 100;

function readNumber(value: string | null, max: number): number | null {
  if (value === null || value.trim() === "") {
    return null;
  }

  const parsed = Number(value);

  if (!Number.isFinite(parsed) || parsed < 0 || parsed > max) {
    return null;
  }

  return parsed;
}

function isCategoryId(value: string | null): value is CategoryId {
  return value !== null && CATEGORY_IDS.includes(value as CategoryId);
}

function isProductSort(value: string | null): value is ProductSort {
  return value !== null && PRODUCT_SORTS.includes(value as ProductSort);
}

export function parseSearchParams(params: URLSearchParams): ProductSearchState {
  const category = params.get("category");
  const sort = params.get("sort");
  const minRating = readNumber(params.get("minRating"), 5);
  const minPrice = readNumber(params.get("minPrice"), 1_000_000);
  const maxPrice = readNumber(params.get("maxPrice"), 1_000_000);
  const brands = [
    ...new Set(
      params
        .getAll("brand")
        .flatMap((value) => value.split(","))
        .map((value) => value.trim())
        .filter((value) => value.length > 0)
    ),
  ];

  return {
    q: (params.get("q") ?? "").trim().slice(0, MAX_QUERY_LENGTH),
    category: isCategoryId(category) ? category : null,
    brands,
    minPrice,
    maxPrice:
      minPrice !== null && maxPrice !== null && maxPrice < minPrice
        ? null
        : maxPrice,
    inStock: params.get("inStock") === "true",
    onSale: params.get("onSale") === "true",
    minRating,
    sort: isProductSort(sort) ? sort : DEFAULT_SEARCH.sort,
  };
}

/** Only non-default values are written, so URLs stay readable. */
export function toSearchParams(state: ProductSearchState): URLSearchParams {
  const params = new URLSearchParams();

  if (state.q) {
    params.set("q", state.q);
  }

  if (state.category) {
    params.set("category", state.category);
  }

  for (const brand of state.brands) {
    params.append("brand", brand);
  }

  if (state.minPrice !== null) {
    params.set("minPrice", String(state.minPrice));
  }

  if (state.maxPrice !== null) {
    params.set("maxPrice", String(state.maxPrice));
  }

  if (state.inStock) {
    params.set("inStock", "true");
  }

  if (state.onSale) {
    params.set("onSale", "true");
  }

  if (state.minRating !== null) {
    params.set("minRating", String(state.minRating));
  }

  if (state.sort !== DEFAULT_SEARCH.sort) {
    params.set("sort", state.sort);
  }

  return params;
}

/** The same names the API validates, so one source builds every request. */
export function toApiQuery(state: ProductSearchState): string {
  return toSearchParams(state).toString();
}

/** Filters only: the search text, the category and the sort are not counted. */
export function activeFilterCount(state: ProductSearchState): number {
  return (
    state.brands.length +
    (state.minPrice !== null || state.maxPrice !== null ? 1 : 0) +
    (state.inStock ? 1 : 0) +
    (state.onSale ? 1 : 0) +
    (state.minRating !== null ? 1 : 0)
  );
}

export function clearFilters(state: ProductSearchState): ProductSearchState {
  return {
    ...state,
    brands: [],
    minPrice: null,
    maxPrice: null,
    inStock: false,
    onSale: false,
    minRating: null,
  };
}
