import { describe, expect, it } from "vitest";
import { pickRelatedProducts } from "./relatedProducts";
import { makeProduct } from "../test/fixtures";

const VIEWED = makeProduct({
  id: 1,
  name: "Trail Runner",
  brand: "Eezey",
  category: "best",
  rating: 4.6,
});

const SAME_BRAND_OTHER_CATEGORY = makeProduct({
  id: 2,
  brand: "Eezey",
  category: "sale",
  rating: 3.5,
});
const SAME_CATEGORY_OTHER_BRAND = makeProduct({
  id: 3,
  brand: "Stride",
  category: "best",
  rating: 4.9,
});
const SAME_BRAND_AND_CATEGORY = makeProduct({
  id: 4,
  brand: "Eezey",
  category: "best",
  rating: 4.1,
});
const UNRELATED = makeProduct({ id: 5, brand: "Volt", category: "new" });

describe("pickRelatedProducts", () => {
  it("keeps only products that share a brand or a category", () => {
    const related = pickRelatedProducts(VIEWED, [
      VIEWED,
      SAME_BRAND_OTHER_CATEGORY,
      SAME_CATEGORY_OTHER_BRAND,
      SAME_BRAND_AND_CATEGORY,
      UNRELATED,
    ]);

    expect(related.map((product) => product.id)).toEqual([4, 2, 3]);
  });

  it("never includes the product being viewed", () => {
    const related = pickRelatedProducts(VIEWED, [VIEWED]);

    expect(related).toEqual([]);
  });

  it("ranks a shared brand above a shared category", () => {
    const related = pickRelatedProducts(VIEWED, [
      SAME_CATEGORY_OTHER_BRAND,
      SAME_BRAND_OTHER_CATEGORY,
    ]);

    expect(related[0]?.id).toBe(SAME_BRAND_OTHER_CATEGORY.id);
  });

  it("breaks ties by rating and then by id", () => {
    const related = pickRelatedProducts(VIEWED, [
      makeProduct({ id: 9, brand: "Eezey", category: "new", rating: 4 }),
      makeProduct({ id: 7, brand: "Eezey", category: "new", rating: 4.8 }),
      makeProduct({ id: 8, brand: "Eezey", category: "new", rating: 4 }),
    ]);

    expect(related.map((product) => product.id)).toEqual([7, 8, 9]);
  });

  it("respects the limit", () => {
    const catalog = Array.from({ length: 10 }, (_, index) =>
      makeProduct({ id: index + 2, brand: "Eezey", category: "best" })
    );

    expect(pickRelatedProducts(VIEWED, [VIEWED, ...catalog], 3)).toHaveLength(3);
  });

  it("returns nothing when the catalog has no relation to the product", () => {
    expect(pickRelatedProducts(VIEWED, [VIEWED, UNRELATED])).toEqual([]);
  });
});
