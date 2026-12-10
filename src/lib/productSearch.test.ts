import { describe, expect, it } from "vitest";
import {
  activeFilterCount,
  clearFilters,
  DEFAULT_SEARCH,
  parseSearchParams,
  toApiQuery,
  toSearchParams,
} from "./productSearch";

describe("parseSearchParams", () => {
  it("returns the defaults for an empty query string", () => {
    expect(parseSearchParams(new URLSearchParams())).toEqual(DEFAULT_SEARCH);
  });

  it("reads every supported value", () => {
    const state = parseSearchParams(
      new URLSearchParams(
        "q=nike&category=new&brand=Nike&brand=Pulse&minPrice=20&maxPrice=300&inStock=true&onSale=true&minRating=4&sort=price-asc"
      )
    );

    expect(state).toEqual({
      q: "nike",
      category: "new",
      brands: ["Nike", "Pulse"],
      minPrice: 20,
      maxPrice: 300,
      inStock: true,
      onSale: true,
      minRating: 4,
      sort: "price-asc",
    });
  });

  it("accepts comma separated brands and drops duplicates", () => {
    const state = parseSearchParams(
      new URLSearchParams("brand=Nike,Pulse&brand=Nike")
    );

    expect(state.brands).toEqual(["Nike", "Pulse"]);
  });

  it("ignores values it cannot trust", () => {
    const state = parseSearchParams(
      new URLSearchParams(
        "category=shoes&sort=cheapest&minRating=9&minPrice=-5&maxPrice=abc"
      )
    );

    expect(state.category).toBeNull();
    expect(state.sort).toBe("featured");
    expect(state.minRating).toBeNull();
    expect(state.minPrice).toBeNull();
    expect(state.maxPrice).toBeNull();
  });

  it("drops a maximum price below the minimum", () => {
    const state = parseSearchParams(
      new URLSearchParams("minPrice=300&maxPrice=100")
    );

    expect(state.minPrice).toBe(300);
    expect(state.maxPrice).toBeNull();
  });

  it("trims and caps the search text", () => {
    const state = parseSearchParams(
      new URLSearchParams(`q=${"a".repeat(200)}`)
    );

    expect(state.q).toHaveLength(100);
    expect(parseSearchParams(new URLSearchParams("q=  nike  ")).q).toBe("nike");
  });
});

describe("toSearchParams", () => {
  it("writes only the values that differ from the defaults", () => {
    expect(toSearchParams(DEFAULT_SEARCH).toString()).toBe("");

    const params = toSearchParams({
      ...DEFAULT_SEARCH,
      q: "nike",
      brands: ["Nike", "Pulse"],
      inStock: true,
      sort: "rating",
    });

    expect(params.toString()).toBe("q=nike&brand=Nike&brand=Pulse&inStock=true&sort=rating");
  });

  it("round trips through the URL", () => {
    const state = {
      q: "shoes",
      category: "sale" as const,
      brands: ["Aster & Co"],
      minPrice: 100,
      maxPrice: 600,
      inStock: true,
      onSale: false,
      minRating: 3,
      sort: "price-desc" as const,
    };

    expect(parseSearchParams(toSearchParams(state))).toEqual(state);
  });

  it("encodes the API query with the same names", () => {
    const query = toApiQuery({
      ...DEFAULT_SEARCH,
      q: "men's",
      category: "best",
    });

    expect(query).toBe("q=men%27s&category=best");
  });
});

describe("activeFilterCount", () => {
  it("counts filters but not the search, the category or the sort", () => {
    expect(activeFilterCount(DEFAULT_SEARCH)).toBe(0);
    expect(
      activeFilterCount({ ...DEFAULT_SEARCH, q: "nike", category: "best", sort: "name" })
    ).toBe(0);
    expect(
      activeFilterCount({
        ...DEFAULT_SEARCH,
        brands: ["Nike", "Pulse"],
        minPrice: 10,
        inStock: true,
        onSale: true,
        minRating: 4,
      })
    ).toBe(6);
  });
});

describe("clearFilters", () => {
  it("keeps the search, the category and the sort", () => {
    const cleared = clearFilters({
      ...DEFAULT_SEARCH,
      q: "nike",
      category: "sale",
      sort: "rating",
      brands: ["Nike"],
      minPrice: 10,
      inStock: true,
    });

    expect(cleared).toEqual({
      ...DEFAULT_SEARCH,
      q: "nike",
      category: "sale",
      sort: "rating",
    });
  });
});
