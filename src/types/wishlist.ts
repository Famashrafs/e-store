import type { Product } from "./product";

export interface WishlistContextValue {
  /** Saved product ids, newest first. This is what gets persisted. */
  ids: number[];
  /** Saved products resolved against the catalog, in the same order. */
  products: Product[];
  count: number;
  loading: boolean;
  error: string | null;
  isWishlisted: (productId: number) => boolean;
  toggleWishlist: (productId: number) => void;
  removeFromWishlist: (productId: number) => void;
  /** Retry resolving the saved ids after a failed catalog request. */
  refresh: () => void;
}
