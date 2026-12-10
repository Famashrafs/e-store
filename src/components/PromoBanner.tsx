import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useProducts } from "../hooks/useProducts";
import type { Product } from "../types";

function discountPercent(product: Product): number {
  if (product.compareAtPrice === null || product.compareAtPrice <= product.price) {
    return 0;
  }

  return Math.round(
    ((product.compareAtPrice - product.price) / product.compareAtPrice) * 100
  );
}

/**
 * The discount banner. Night block, white headline, gold accent, and the photo
 * of a product that is actually on sale in the catalog, so the promise and the
 * picture always agree.
 */
function PromoBanner() {
  const { products } = useProducts();
  // The four deepest real discounts, so the dots stay readable.
  const onSale = products
    .filter((product) => discountPercent(product) > 0 && product.stock > 0)
    .sort((a, b) => discountPercent(b) - discountPercent(a))
    .slice(0, 4);
  const [active, setActive] = useState(0);

  if (onSale.length === 0) {
    return null;
  }

  const current = onSale[active % onSale.length];

  if (!current) {
    return null;
  }

  const percent = discountPercent(current);

  const goTo = (index: number) => setActive((index + onSale.length) % onSale.length);

  return (
    <section className="relative py-2">
      <div className="relative mx-auto max-w-[80rem] px-4 md:px-14">
        {/* arrows sit on the page background, outside the band */}
        {onSale.length > 1 ? (
          <>
            <button
              type="button"
              onClick={() => goTo(active - 1)}
              aria-label="Previous deal"
              className="absolute left-1 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-line bg-cream text-ink shadow-pill transition-colors hover:border-ink md:flex"
            >
              <ArrowLeft size={16} />
            </button>
            <button
              type="button"
              onClick={() => goTo(active + 1)}
              aria-label="Next deal"
              className="absolute right-1 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-line bg-cream text-ink shadow-pill transition-colors hover:border-ink md:flex"
            >
              <ArrowRight size={16} />
            </button>
          </>
        ) : null}

        <div className="flex flex-col gap-6 bg-night px-6 py-7 md:grid md:grid-cols-3 md:items-center md:gap-8 md:px-10 md:py-8">
          <div
            key={current.id}
            className="animate-show flex min-w-0 flex-col justify-between gap-6 md:col-span-2 md:self-stretch"
          >
            <div>
              <p className="m-0 text-[0.65rem] font-bold uppercase tracking-[0.22em] text-on-night/70">
                on sale right now
              </p>
              <h2 className="m-0 mt-2 max-w-[20ch] text-[clamp(2rem,4.6vw,3.7rem)] font-black uppercase leading-[0.88] tracking-[-0.03em] text-on-night">
                {current.name}
              </h2>
              {current.brand ? (
                <p className="m-0 mt-3 text-[0.7rem] font-bold uppercase tracking-[0.2em] text-on-night/55">
                  {current.brand}
                </p>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-5">
              <div className="flex flex-wrap items-center gap-4">
                <Link
                  to={`/product/${current.id}`}
                  className="inline-flex items-center gap-2 rounded-full bg-gold px-6 py-2.5 text-xs font-bold uppercase tracking-wide text-night no-underline transition-colors hover:bg-ink hover:text-cream"
                >
                  order now
                  <ArrowRight size={16} />
                </Link>

                {onSale.length > 1 ? (
                  <div className="flex items-center gap-2 md:hidden">
                    <button
                      type="button"
                      onClick={() => goTo(active - 1)}
                      aria-label="Previous deal"
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-on-night/25 bg-transparent text-on-night"
                    >
                      <ArrowLeft size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => goTo(active + 1)}
                      aria-label="Next deal"
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-on-night/25 bg-transparent text-on-night"
                    >
                      <ArrowRight size={14} />
                    </button>
                  </div>
                ) : null}

                {onSale.length > 1 ? (
                  <div className="flex items-center gap-2">
                    {onSale.map((product, index) => (
                      <button
                        key={product.id}
                        type="button"
                        onClick={() => goTo(index)}
                        aria-label={`Show deal ${index + 1} of ${onSale.length}`}
                        aria-current={index === active % onSale.length}
                        className={`h-2 cursor-pointer rounded-full border-none transition-all ${
                          index === active % onSale.length
                            ? "w-8 bg-gold"
                            : "w-2 bg-cream/30"
                        }`}
                      />
                    ))}
                  </div>
                ) : null}
              </div>

              <p className="m-0 text-sm font-bold uppercase tracking-[0.16em] text-gold">
                {percent}% off
              </p>
            </div>
          </div>

          <div className="relative h-[9rem] w-[9rem] shrink-0 self-end md:h-[15rem] md:w-full md:self-auto">
            <div
              aria-hidden="true"
              className="absolute inset-1 rounded-full bg-gold/25 blur-2xl"
            />
            <img
              key={current.id}
              src={current.image}
              alt={current.name}
              className="relative h-full w-full rounded-[1.25rem] object-cover"
            />
            <span className="absolute -top-2 right-0 rounded-full bg-cream px-4 py-2 text-xs font-black text-ink shadow-pill">
              ${current.price}
              {current.compareAtPrice ? (
                <span className="ml-2 font-normal text-muted line-through">
                  ${current.compareAtPrice}
                </span>
              ) : null}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

export default PromoBanner;
