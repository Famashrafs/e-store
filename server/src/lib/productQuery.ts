import type { CategoryId, ProductSort } from "../../../shared/product";
import { CATEGORY_IDS, PRODUCT_SORTS } from "../../../shared/product";
import type { FieldError } from "../../../shared/user";
import type { ValidationResult } from "./validation";

export interface ProductFilter {
  q: string | null;
  category: CategoryId | null;
  brands: string[];
  minPrice: number | null;
  maxPrice: number | null;
  inStock: boolean;
  onSale: boolean;
  minRating: number | null;
  sort: ProductSort;
}

export const DEFAULT_PRODUCT_FILTER: ProductFilter = {
  q: null,
  category: null,
  brands: [],
  minPrice: null,
  maxPrice: null,
  inStock: false,
  onSale: false,
  minRating: null,
  sort: "featured",
};

const MAX_QUERY_LENGTH = 100;
const MAX_BRANDS = 50;
const MAX_PRICE = 1_000_000;

function asArray(value: unknown): unknown[] {
  if (value === undefined) {
    return [];
  }

  return Array.isArray(value) ? value : [value];
}

function isCategoryId(value: unknown): value is CategoryId {
  return (
    typeof value === "string" && CATEGORY_IDS.includes(value as CategoryId)
  );
}

function isProductSort(value: unknown): value is ProductSort {
  return (
    typeof value === "string" && PRODUCT_SORTS.includes(value as ProductSort)
  );
}

function readBoolean(
  value: unknown,
  field: string,
  fields: FieldError[]
): boolean {
  if (value === undefined) {
    return false;
  }

  if (value === true || value === "true" || value === "1") {
    return true;
  }

  if (value === false || value === "false" || value === "0") {
    return false;
  }

  fields.push({ field, message: "Use true or false" });
  return false;
}

function readPrice(
  value: unknown,
  field: string,
  fields: FieldError[]
): number | null {
  if (value === undefined || value === "") {
    return null;
  }

  const parsed = typeof value === "number" ? value : Number(value);

  if (!Number.isFinite(parsed) || parsed < 0 || parsed > MAX_PRICE) {
    fields.push({
      field,
      message: `Price must be a number between 0 and ${MAX_PRICE}`,
    });
    return null;
  }

  return parsed;
}

/**
 * Turns raw query parameters into a filter. Anything malformed is reported as
 * a field error instead of being silently ignored, so a bad link never shows
 * the wrong products.
 */
export function parseProductQuery(
  query: Record<string, unknown>
): ValidationResult<ProductFilter> {
  const fields: FieldError[] = [];
  const filter: ProductFilter = { ...DEFAULT_PRODUCT_FILTER };

  const rawQuery = asArray(query.q)[0];

  if (rawQuery !== undefined) {
    if (typeof rawQuery !== "string") {
      fields.push({ field: "q", message: "Search text must be a single value" });
    } else {
      const trimmed = rawQuery.trim().slice(0, MAX_QUERY_LENGTH);
      filter.q = trimmed.length > 0 ? trimmed : null;
    }
  }

  const rawCategory = asArray(query.category)[0];

  if (rawCategory !== undefined) {
    if (isCategoryId(rawCategory)) {
      filter.category = rawCategory;
    } else {
      fields.push({
        field: "category",
        message: `Category must be one of ${CATEGORY_IDS.join(", ")}`,
      });
    }
  }

  const brands = asArray(query.brand)
    .flatMap((value) => (typeof value === "string" ? value.split(",") : []))
    .map((value) => value.trim())
    .filter((value) => value.length > 0);

  if (brands.length > MAX_BRANDS) {
    fields.push({
      field: "brand",
      message: `Select at most ${MAX_BRANDS} brands`,
    });
  } else {
    filter.brands = [...new Set(brands)];
  }

  filter.minPrice = readPrice(asArray(query.minPrice)[0], "minPrice", fields);
  filter.maxPrice = readPrice(asArray(query.maxPrice)[0], "maxPrice", fields);

  if (
    filter.minPrice !== null &&
    filter.maxPrice !== null &&
    filter.minPrice > filter.maxPrice
  ) {
    fields.push({
      field: "minPrice",
      message: "Minimum price must not be greater than maximum price",
    });
  }

  filter.inStock = readBoolean(asArray(query.inStock)[0], "inStock", fields);
  filter.onSale = readBoolean(asArray(query.onSale)[0], "onSale", fields);

  const rawRating = asArray(query.minRating)[0];

  if (rawRating !== undefined && rawRating !== "") {
    const parsed = typeof rawRating === "number" ? rawRating : Number(rawRating);

    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 5) {
      fields.push({
        field: "minRating",
        message: "Rating must be a number between 0 and 5",
      });
    } else {
      filter.minRating = parsed;
    }
  }

  const rawSort = asArray(query.sort)[0];

  if (rawSort !== undefined) {
    if (isProductSort(rawSort)) {
      filter.sort = rawSort;
    } else {
      fields.push({
        field: "sort",
        message: `Sort must be one of ${PRODUCT_SORTS.join(", ")}`,
      });
    }
  }

  if (fields.length > 0) {
    return { ok: false, fields };
  }

  return { ok: true, value: filter };
}
