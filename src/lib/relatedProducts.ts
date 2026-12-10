import type { Product } from "../types";

/**
 * Related products share a brand or a category with the one being viewed.
 * A shared brand counts for more than a shared category, then the better
 * rated product wins, then the lower id so the order is stable.
 */
export function pickRelatedProducts(
  product: Product,
  catalog: Product[],
  limit = 4
): Product[] {
  return catalog
    .filter((candidate) => candidate.id !== product.id)
    .map((candidate) => ({
      candidate,
      score:
        (candidate.brand === product.brand ? 2 : 0) +
        (candidate.category === product.category ? 1 : 0),
    }))
    .filter((entry) => entry.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.candidate.rating - a.candidate.rating ||
        a.candidate.id - b.candidate.id
    )
    .slice(0, limit)
    .map((entry) => entry.candidate);
}
