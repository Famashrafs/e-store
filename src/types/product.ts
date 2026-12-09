export type CategoryId = "best" | "new" | "sale";

export interface Category {
  id: CategoryId;
  label: string;
}

export interface Product {
  id: number;
  category: CategoryId;
  name: string;
  price: number;
  image: string;
  rating: number;
  ratingCount: string;
}

/**
 * A product selection that can be attached to a cart item in a future
 * enhancement. Variants are intentionally not part of the current cart flow.
 */
export interface ProductVariant {
  color: string;
  size: string;
}
