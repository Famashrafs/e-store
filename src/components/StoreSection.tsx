import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import ProductCard from "./ProductCard";
import Reveal from "./Reveal";
import { categories } from "../data/products";
import type { CategoryId, Product } from "../types";

interface StoreSectionProps {
  products: Product[];
  loading: boolean;
  error: string | null;
}

function StoreSection({ products, loading, error }: StoreSectionProps) {
  const [params, setParams] = useSearchParams();
  const requested = params.get("category");
  const activeTab: CategoryId =
    requested === "new" || requested === "sale" || requested === "best"
      ? requested
      : "best";

  const activeLabel =
    categories.find((tab) => tab.id === activeTab)?.label ?? "Best Seller";
  const visible = products.filter((product) => product.category === activeTab);

  // The tab lives in the URL, so it can be linked and the browser can go back.
  function selectTab(id: CategoryId) {
    const next = new URLSearchParams(params);
    next.set("category", id);
    setParams(next);
  }

  return (
    <section aria-labelledby="store-heading" className="px-6 py-16">
      <div className="mx-auto max-w-[80rem]">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="m-0 text-[0.7rem] font-bold uppercase tracking-[0.22em] text-muted">
              In the store
            </p>
            <h2
              id="store-heading"
              className="m-0 mt-2 text-[clamp(2rem,3.6vw,3rem)] font-black leading-[1.02] tracking-[-0.03em] text-ink"
            >
              {activeLabel}
            </h2>
          </div>

          <div
            className="flex flex-wrap gap-2"
            aria-label="Choose a category"
          >
            {categories.map((tab) => {
              const active = activeTab === tab.id;

              return (
                <button
                  key={tab.id}
                  onClick={() => selectTab(tab.id)}
                  aria-pressed={active}
                  className={`cursor-pointer rounded-full border px-5 py-2 text-xs font-bold uppercase tracking-[0.14em] transition-colors ${
                    active
                      ? "border-ink bg-ink text-cream"
                      : "border-line bg-transparent text-ink hover:border-ink"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {loading && (
          <p className="py-10 text-center text-muted">Loading products…</p>
        )}

        {error !== null && (
          <p className="py-10 text-center text-sale">
            Could not load products: {error}
          </p>
        )}

        {!loading && error === null && visible.length === 0 && (
          <p className="py-10 text-center text-muted">
            Nothing in this category right now.
          </p>
        )}

        <div className="mt-10 grid grid-cols-1 justify-items-center gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {visible.map((product) => (
            <Reveal key={product.id} className="w-full">
              <ProductCard product={product} />
            </Reveal>
          ))}
        </div>

        <div className="mt-10 flex justify-center">
          <Link
            to={`/shop?category=${activeTab}`}
            className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-[0.14em] text-ink underline decoration-gold decoration-2 underline-offset-[6px] transition-colors hover:text-gold"
          >
            See all {activeLabel} products
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </section>
  );
}

export default StoreSection;
