import { useEffect, useState, type FormEvent } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import ProductCard from "../components/ProductCard";
import { categories } from "../data/products";
import { useProductFacets } from "../hooks/useProductFacets";
import { useProductSearch } from "../hooks/useProductSearch";
import { useProducts } from "../hooks/useProducts";
import { RATING_FILTERS, SORT_LABELS } from "../lib/productSearch";
import { PRODUCT_SORTS } from "../types";
import type { ProductSort } from "../types";

function ShopPage() {
  const { search, setSearch, toggleBrand, resetFilters, activeCount, query } =
    useProductSearch();
  const { products, loading, error } = useProducts(query);
  const { facets } = useProductFacets();

  const [filtersOpen, setFiltersOpen] = useState(false);
  const [minPrice, setMinPrice] = useState(search.minPrice?.toString() ?? "");
  const [maxPrice, setMaxPrice] = useState(search.maxPrice?.toString() ?? "");

  // Keep the inputs in step with the URL, including back and forward.
  useEffect(() => {
    setMinPrice(search.minPrice?.toString() ?? "");
    setMaxPrice(search.maxPrice?.toString() ?? "");
  }, [search.minPrice, search.maxPrice]);

  const categoryLabel = categories.find(
    (category) => category.id === search.category
  )?.label;

  const heading = search.q
    ? `Results for “${search.q}”`
    : categoryLabel ?? "All products";

  function applyPrice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const parsedMin = minPrice.trim() === "" ? null : Number(minPrice);
    const parsedMax = maxPrice.trim() === "" ? null : Number(maxPrice);

    setSearch({
      minPrice: parsedMin !== null && Number.isFinite(parsedMin) ? parsedMin : null,
      maxPrice: parsedMax !== null && Number.isFinite(parsedMax) ? parsedMax : null,
    });
  }

  return (
    <div className="px-4 py-10 md:px-8 max-w-[1400px] mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold m-0">{heading}</h1>
          <p className="text-muted m-0 mt-1">
            {loading
              ? "Loading products…"
              : products.length === 1
                ? "1 product"
                : `${products.length} products`}
          </p>
        </div>

        {search.q ? (
          <button
            onClick={() => setSearch({ q: "" })}
            className="flex items-center gap-1.5 bg-transparent border-none cursor-pointer text-ink font-bold"
          >
            <X size={16} />
            Clear search
          </button>
        ) : null}
      </div>

      <div className="flex flex-col lg:flex-row gap-8 mt-6">
        <aside className="lg:w-[260px] shrink-0">
          <button
            onClick={() => setFiltersOpen((open) => !open)}
            aria-expanded={filtersOpen}
            aria-controls="shop-filters"
            className="lg:hidden flex items-center gap-2 w-full justify-center bg-ink text-cream border-none rounded-[10px] px-4 py-2.5 font-bold cursor-pointer"
          >
            <SlidersHorizontal size={18} />
            Filters
            {activeCount > 0 ? ` (${activeCount})` : ""}
          </button>

          <div
            id="shop-filters"
            className={`${filtersOpen ? "block" : "hidden lg:block"} mt-4 lg:mt-0`}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold m-0">Filters</h2>
              {activeCount > 0 ? (
                <button
                  onClick={resetFilters}
                  className="bg-transparent border-none cursor-pointer text-ink font-bold text-sm"
                >
                  Clear all
                </button>
              ) : null}
            </div>

            <fieldset className="border-none p-0 m-0 mt-5">
              <legend className="font-bold mb-2">Category</legend>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setSearch({ category: null })}
                  aria-pressed={search.category === null}
                  className={`px-3 py-1.5 rounded-[35px] border-2 cursor-pointer text-sm ${
                    search.category === null
                      ? "bg-night text-on-night border-ink"
                      : "bg-transparent border-line"
                  }`}
                >
                  All
                </button>
                {categories.map((category) => (
                  <button
                    key={category.id}
                    onClick={() => setSearch({ category: category.id })}
                    aria-pressed={search.category === category.id}
                    className={`px-3 py-1.5 rounded-[35px] border-2 cursor-pointer text-sm ${
                      search.category === category.id
                        ? "bg-night text-on-night border-ink"
                        : "bg-transparent border-line"
                    }`}
                  >
                    {category.label}
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset className="border-none p-0 m-0 mt-6">
              <legend className="font-bold mb-2">Brand</legend>
              {facets ? (
                <div className="max-h-[220px] overflow-y-auto pr-2 flex flex-col gap-1.5 border-2 border-line rounded-[10px] p-2">
                  {facets.brands.map((brand) => (
                    <label key={brand} className="flex items-center gap-2 text-sm cursor-pointer">
                      <input
                        type="checkbox"
                        checked={search.brands.includes(brand)}
                        onChange={() => toggleBrand(brand)}
                      />
                      {brand}
                    </label>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted m-0">Loading brands…</p>
              )}
            </fieldset>

            <form onSubmit={applyPrice} className="mt-6">
              <fieldset className="border-none p-0 m-0">
                <legend className="font-bold mb-2">Price</legend>
                <div className="flex items-center gap-2">
                  <label className="flex-1">
                    <span className="block text-xs text-muted">Min</span>
                    <input
                      type="number"
                      min={0}
                      inputMode="numeric"
                      value={minPrice}
                      onChange={(event) => setMinPrice(event.target.value)}
                      placeholder={facets ? String(facets.priceMin) : "0"}
                      className="w-full border-2 border-line rounded-[10px] px-2 py-1.5"
                    />
                  </label>
                  <label className="flex-1">
                    <span className="block text-xs text-muted">Max</span>
                    <input
                      type="number"
                      min={0}
                      inputMode="numeric"
                      value={maxPrice}
                      onChange={(event) => setMaxPrice(event.target.value)}
                      placeholder={facets ? String(facets.priceMax) : "0"}
                      className="w-full border-2 border-line rounded-[10px] px-2 py-1.5"
                    />
                  </label>
                </div>
              </fieldset>
              <button
                type="submit"
                className="mt-2 w-full bg-night text-on-night border-none rounded-[10px] px-4 py-2 font-bold cursor-pointer"
              >
                Apply price
              </button>
            </form>

            <fieldset className="border-none p-0 m-0 mt-6">
              <legend className="font-bold mb-2">Rating</legend>
              <div className="flex flex-col gap-1.5 text-sm">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="rating"
                    checked={search.minRating === null}
                    onChange={() => setSearch({ minRating: null })}
                  />
                  Any rating
                </label>
                {RATING_FILTERS.map((rating) => (
                  <label key={rating} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="rating"
                      checked={search.minRating === rating}
                      onChange={() => setSearch({ minRating: rating })}
                    />
                    {rating} stars &amp; up
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset className="border-none p-0 m-0 mt-6">
              <legend className="font-bold mb-2">Availability</legend>
              <div className="flex flex-col gap-1.5 text-sm">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={search.inStock}
                    onChange={(event) => setSearch({ inStock: event.target.checked })}
                  />
                  In stock only
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={search.onSale}
                    onChange={(event) => setSearch({ onSale: event.target.checked })}
                  />
                  On sale
                </label>
              </div>
            </fieldset>
          </div>
        </aside>

        <section className="flex-1">
          <div className="flex items-center justify-end gap-3 mb-4">
            <label htmlFor="shop-sort" className="font-bold text-sm">
              Sort
            </label>
            <select
              id="shop-sort"
              value={search.sort}
              onChange={(event) =>
                setSearch({ sort: event.target.value as ProductSort })
              }
              className="border-2 border-line rounded-[10px] px-2 py-1.5"
            >
              {PRODUCT_SORTS.map((sort) => (
                <option key={sort} value={sort}>
                  {SORT_LABELS[sort]}
                </option>
              ))}
            </select>
          </div>

          {error ? (
            <div role="alert" className="border-2 border-sale bg-sale/10 p-4">
              <p className="font-bold text-sale m-0">
                We could not load products. {error}
              </p>
            </div>
          ) : null}

          {!error && !loading && products.length === 0 ? (
            <div className="border border-line bg-sand p-8">
              <p className="text-lg m-0">No products match these filters</p>
              <p className="text-muted">
                Try removing a filter or searching for something else.
              </p>
              <button
                onClick={resetFilters}
                className="mt-3 bg-ink border-none rounded-[10px] text-cream px-4 py-2 font-bold cursor-pointer"
              >
                Clear filters
              </button>
            </div>
          ) : null}

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6 justify-items-center">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

export default ShopPage;
