export type CategoryId = "best" | "new" | "sale";

export interface Category {
  id: CategoryId;
  label: string;
}

export const CATEGORY_IDS: CategoryId[] = ["best", "new", "sale"];

export const PRODUCT_SORTS = [
  "featured",
  "price-asc",
  "price-desc",
  "rating",
  "name",
] as const;

export type ProductSort = (typeof PRODUCT_SORTS)[number];

/** Who took a gallery photo, and where it was published. */
export interface ProductImageCredit {
  /** The photographer's handle on the source site, e.g. "@jausions". */
  name: string;
  /** The photo's own page on the source site. */
  url: string;
  /**
   * The picture this credit belongs to. A credit with no picture is an older
   * record that applies to the gallery position; an uploaded picture with no
   * credit shows no credit line at all.
   */
  image?: string;
}

/**
 * A colourway the product really comes in. `image` is set only when there is a
 * photo of that colourway: the swatch then switches the main picture, and a
 * colour with no photo of its own keeps the product's default picture rather
 * than borrowing one that shows a different colour.
 */
export interface ProductColor {
  name: string;
  /** The colour itself, as a CSS colour, for the swatch. */
  hex: string;
  image?: string;
}

/** What we know about one gallery picture, kept with the picture itself. */
export interface ProductImageMeta {
  /** The picture this describes, exactly as it appears in `images`. */
  url: string;
  /** Describes the picture for screen readers and when it cannot load. */
  alt?: string;
  /** Who took it and where it was published, when it is not our own photo. */
  credit?: { name: string; url: string };
}

export interface Product {
  id: number;
  category: CategoryId;
  name: string;
  brand: string;
  price: number;
  /** The original price when the product is on sale, otherwise null. */
  compareAtPrice: number | null;
  image: string;
  rating: number;
  ratingCount: string;
  /** Units available. 0 means out of stock. */
  stock: number;
  /** The gallery, main image first. Always at least one entry. */
  images: string[];
  /**
   * Per-picture alt text and credit. This is the current shape; `imageCredits`
   * is kept for records written before it existed.
   */
  imageMeta?: ProductImageMeta[];
  /** One credit per gallery photo, in the same order. Older records only. */
  imageCredits?: ProductImageCredit[];
  /** The colourways it comes in. Absent when the product has no colour choice. */
  colors?: ProductColor[];
  /** The sizes it comes in. Absent when the product has no size choice. */
  sizes?: string[];
  description: string;
}

/**
 * A product selection that can be attached to a cart item in a future
 * enhancement. Variants are intentionally not part of the current cart flow.
 */
export interface ProductVariant {
  color: string;
  size: string;
}

/** Everything the shop page needs to build its filter controls. */
export interface ProductFacets {
  brands: string[];
  priceMin: number;
  priceMax: number;
  total: number;
}
