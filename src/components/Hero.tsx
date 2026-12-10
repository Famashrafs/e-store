import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, Star } from "lucide-react";
import { useProducts } from "../hooks/useProducts";
import { categories } from "../data/products";
import type { CategoryId, Product } from "../types";
import { imageUrl } from "../lib/imageUrl";

const SLIDE_INTERVAL = 6000;
const TOUCH_PAUSE = 8000;

type Layout = "split" | "fullbleed" | "editorial";

interface Slide {
  category: CategoryId;
  product: Product;
  layout: Layout;
}

/**
 * One product per category. Each slide gets its own composition, not a variant
 * of the same one: a split shop slide, a full-bleed campaign shot, and an
 * editorial spread.
 */
function pickSlides(products: Product[]): Slide[] {
  const layouts: Record<CategoryId, Layout> = {
    best: "split",
    new: "fullbleed",
    sale: "editorial",
  };

  return categories.flatMap((category) => {
    const inCategory = products.filter(
      (product) => product.category === category.id
    );
    const product =
      inCategory.find((entry) => entry.stock > 0) ?? inCategory[0];

    return product
      ? [{ category: category.id, product, layout: layouts[category.id] }]
      : [];
  });
}

function labelFor(category: CategoryId): string {
  return categories.find((entry) => entry.id === category)?.label ?? category;
}

function headlineFor(category: CategoryId): string {
  switch (category) {
    case "best":
      return "Best sellers, in stock.";
    case "new":
      return "New arrivals, in stock.";
    default:
      return "On sale, in stock.";
  }
}

function ctaFor(category: CategoryId): string {
  switch (category) {
    case "best":
      return "shop best sellers";
    case "new":
      return "shop new arrivals";
    default:
      return "shop the sale";
  }
}

function stockLabel(product: Product): string {
  return product.stock > 0 ? `${product.stock} in stock` : "out of stock";
}

/* ---------------------------------------------------------------- slide 1 */

function SplitSlide({ slide }: { slide: Slide }) {
  const { product } = slide;

  return (
    <div className="grid items-center gap-14 lg:grid-cols-2">
      <div className="flex flex-col items-start">
        <span className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-4 py-1.5 text-xs font-bold tracking-[0.14em] text-muted uppercase">
          <span className="h-1.5 w-1.5 rounded-full bg-gold" />
          {labelFor(slide.category)}
        </span>

        <h1 className="mt-6 text-[clamp(2.4rem,5.2vw,4.4rem)] leading-[0.92] font-black uppercase tracking-[-0.03em] text-ink">
          {headlineFor(slide.category)}
        </h1>

        <p className="mt-6 line-clamp-3 max-w-[30rem] text-base leading-relaxed text-muted">
          {product.description}
        </p>

        <div className="mt-9 flex flex-wrap items-center gap-4">
          <Link
            to={`/shop?category=${slide.category}`}
            className="inline-flex items-center gap-2 bg-ink px-7 py-3.5 text-sm font-bold tracking-[0.14em] text-cream uppercase no-underline transition-colors hover:bg-gold hover:text-night"
          >
            {ctaFor(slide.category)}
            <ArrowRight size={16} />
          </Link>
          <Link
            to={`/product/${product.id}`}
            className="inline-flex items-center gap-2 border border-ink bg-transparent px-7 py-3.5 text-sm font-bold tracking-[0.14em] text-ink uppercase no-underline transition-colors hover:bg-sky"
          >
            view product
          </Link>
        </div>
      </div>

      <div className="relative mx-auto w-full max-w-[30rem]">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-4 bottom-10 rounded-full bg-sand"
        />

        <div className="relative mx-auto flex aspect-square w-[86%] items-center justify-center overflow-hidden rounded-[2rem]">
          <img
            src={imageUrl(product.image, "medium")}
            alt={product.name}
            className="h-full w-full object-cover"
          />
        </div>

        <span className="absolute -top-3 left-4 rounded-full bg-card px-4 py-2 text-xs font-bold text-ink shadow-pill">
          {product.brand}
        </span>

        <span className="absolute top-1/3 -left-6 flex items-center gap-1 rounded-full bg-card px-4 py-2 text-xs font-bold text-ink shadow-pill">
          <Star size={13} className="text-gold" fill="currentColor" />
          {product.rating} out of 5
        </span>

        <span className="absolute -right-3 bottom-28 rounded-full bg-card px-4 py-2 text-xs font-bold text-success shadow-pill">
          {stockLabel(product)}
        </span>

        <Link
          to={`/product/${product.id}`}
          className="absolute -bottom-6 left-1/2 flex w-[85%] -translate-x-1/2 items-center justify-between gap-4 rounded-2xl bg-card px-5 py-4 no-underline shadow-float transition-transform hover:-translate-y-1"
        >
          <span className="min-w-0">
            <span className="block truncate text-sm font-bold text-ink">
              {product.name}
            </span>
            <span className="mt-0.5 block text-xs text-muted">
              {product.brand}
            </span>
          </span>
          <span className="flex shrink-0 items-baseline gap-2">
            <span className="text-lg font-black text-ink">${product.price}</span>
            {product.compareAtPrice ? (
              <span className="text-xs text-muted line-through">
                ${product.compareAtPrice}
              </span>
            ) : null}
          </span>
        </Link>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- slide 2 */

function FullBleedSlide({ slide }: { slide: Slide }) {
  const { product } = slide;

  return (
    <div className="relative flex min-h-[46rem] items-end overflow-hidden rounded-[2rem] bg-night lg:min-h-[34rem]">
      <img
        src={imageUrl(product.image, "medium")}
        alt={product.name}
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-night via-night/60 to-night/10"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-night/90 via-night/55 to-transparent"
      />

      <div className="relative w-full px-8 py-10 md:px-14 md:py-12">
        <p className="m-0 flex items-center gap-2 text-xs font-bold tracking-[0.2em] text-on-night/70 uppercase">
          <span className="h-1.5 w-1.5 rounded-full bg-gold" />
          {labelFor(slide.category)}
        </p>

        <h1 className="mt-5 max-w-[26rem] text-[clamp(2.6rem,5.4vw,4.6rem)] leading-[0.9] font-black tracking-[-0.035em] text-on-night">
          {headlineFor(slide.category)}
        </h1>

        <p className="mt-5 line-clamp-2 max-w-[30rem] text-base leading-relaxed text-on-night/75">
          {product.description}
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
          <Link
            to={`/shop?category=${slide.category}`}
            className="inline-flex items-center gap-2 rounded-full bg-gold px-7 py-3.5 text-sm font-bold tracking-wide text-night uppercase no-underline transition-colors hover:bg-cream"
          >
            {ctaFor(slide.category)}
            <ArrowRight size={16} />
          </Link>
          <Link
            to={`/product/${product.id}`}
            className="inline-flex items-center gap-2 border-b border-on-night/40 pb-1 text-sm font-bold tracking-wide text-on-night uppercase no-underline transition-colors hover:border-gold hover:text-gold"
          >
            view product
            <ArrowRight size={14} />
          </Link>
        </div>

        <p className="mt-7 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-bold tracking-[0.16em] text-on-night/70 uppercase">
          <span>{product.brand}</span>
          <span aria-hidden="true" className="text-on-night/30">
            /
          </span>
          <span className="text-cream">
            ${product.price}
            {product.compareAtPrice ? (
              <span className="ml-2 font-normal text-on-night/50 line-through">
                ${product.compareAtPrice}
              </span>
            ) : null}
          </span>
          <span aria-hidden="true" className="text-on-night/30">
            /
          </span>
          <span className="flex items-center gap-1 text-gold">
            <Star size={12} fill="currentColor" />
            {product.rating} of 5
          </span>
          <span aria-hidden="true" className="text-on-night/30">
            /
          </span>
          <span>{stockLabel(product)}</span>
        </p>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- slide 3 */

function EditorialSlide({ slide }: { slide: Slide }) {
  const { product } = slide;

  return (
    <div className="relative min-h-[46rem] overflow-hidden rounded-[2rem] bg-sand px-8 py-12 md:px-14 md:py-14 lg:min-h-[34rem]">
      <div className="flex items-start justify-between gap-6 text-[11px] font-bold tracking-[0.2em] text-muted uppercase">
        <span className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-gold" />
          {labelFor(slide.category)}
        </span>
        <span>{stockLabel(product)}</span>
      </div>

      <div className="relative mt-6 lg:mt-4">
        <h1 className="relative max-w-[12ch] text-[clamp(2.9rem,8vw,6.4rem)] leading-[0.84] font-black tracking-[-0.045em] text-ink uppercase">
          {headlineFor(slide.category)}
        </h1>

        {/* the shot sits over the type, no frame, edges faded into the panel */}
        <div className="pointer-events-none relative z-10 ml-auto -mt-2 h-[18rem] w-[64%] max-w-[18rem] lg:absolute lg:top-[-1.5rem] lg:right-0 lg:mt-0 lg:h-[23rem] lg:w-[17.5rem]">
          <img
            src={imageUrl(product.image, "medium")}
            alt={product.name}
            className="h-full w-full -rotate-2 rounded-t-[9rem] rounded-b-[1.25rem] object-cover shadow-float"
          />

          {/* price tag */}
          <span className="absolute top-6 -left-4 -rotate-[9deg] rounded-sm bg-ink px-4 py-2.5 text-base font-black tracking-tight text-cream shadow-float">
            ${product.price}
            {product.compareAtPrice ? (
              <span className="ml-2 text-xs font-normal text-on-night/50 line-through">
                ${product.compareAtPrice}
              </span>
            ) : null}
          </span>
        </div>
      </div>

      <div className="relative z-20 mt-10 flex flex-col items-start gap-6 lg:mt-8">
        <p className="m-0 line-clamp-2 max-w-[24rem] text-sm leading-relaxed text-muted">
          {product.description}
        </p>

        <div className="flex flex-wrap items-center gap-6">
          <Link
            to={`/shop?category=${slide.category}`}
            className="inline-flex items-center gap-2 rounded-none bg-ink px-8 py-4 text-xs font-bold tracking-[0.18em] text-cream uppercase no-underline transition-colors hover:bg-gold hover:text-night"
          >
            {ctaFor(slide.category)}
            <ArrowRight size={15} />
          </Link>
          <Link
            to={`/product/${product.id}`}
            className="text-xs font-bold tracking-[0.18em] text-ink uppercase underline decoration-line decoration-1 underline-offset-[6px] transition-colors hover:decoration-gold"
          >
            {product.name}
          </Link>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------- hero */

function SlideBody({ slide }: { slide: Slide }) {
  switch (slide.layout) {
    case "fullbleed":
      return <FullBleedSlide slide={slide} />;
    case "editorial":
      return <EditorialSlide slide={slide} />;
    default:
      return <SplitSlide slide={slide} />;
  }
}

/**
 * The home hero. Three slides, three separate designs: a split shop slide, a
 * full-bleed campaign shot and an editorial spread. They share only the
 * palette, the type, the fixed panel height (so nothing jumps) and the
 * controls.
 */
function Hero() {
  const { products, loading } = useProducts();
  const slides = pickSlides(products);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const touchTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const query = window.matchMedia?.("(prefers-reduced-motion: reduce)");

    if (query) {
      setReducedMotion(query.matches);
    }
  }, []);

  useEffect(() => {
    return () => window.clearTimeout(touchTimer.current);
  }, []);

  useEffect(() => {
    if (paused || reducedMotion || slides.length < 2) {
      return;
    }

    const timer = window.setInterval(() => {
      setActive((current) => (current + 1) % slides.length);
    }, SLIDE_INTERVAL);

    return () => window.clearInterval(timer);
  }, [paused, reducedMotion, slides.length]);

  const goTo = (index: number) => {
    if (slides.length === 0) {
      return;
    }

    setActive((index + slides.length) % slides.length);
  };

  const brands = new Set(products.map((product) => product.brand));
  const inStock = products.filter((product) => product.stock > 0).length;
  const averageRating =
    products.length > 0
      ? products.reduce((sum, product) => sum + product.rating, 0) /
        products.length
      : 0;

  const stats = [
    { value: String(products.length), label: "products in the catalog" },
    { value: String(brands.size), label: "brands" },
    { value: averageRating.toFixed(1), label: "average rating" },
    { value: String(inStock), label: "ready to ship" },
  ];

  const current = slides[active];

  return (
    <section
      className="bg-sky"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={() => {
        window.clearTimeout(touchTimer.current);
        setPaused(true);
      }}
      onTouchEnd={() => {
        window.clearTimeout(touchTimer.current);
        touchTimer.current = window.setTimeout(
          () => setPaused(false),
          TOUCH_PAUSE
        );
      }}
    >
      <div className="mx-auto w-full max-w-[1360px] px-4 py-6 md:px-8 md:py-10">
        <div className="relative bg-cream px-6 py-12 md:px-10 md:py-14 lg:px-14">
        <div className="relative min-h-[38rem] lg:min-h-[30rem]">
          {current ? (
            <div key={current.category} className="animate-show">
              <SlideBody slide={current} />
            </div>
          ) : (
            <div className="flex min-h-[46rem] items-center text-sm text-muted lg:min-h-[34rem]">
              {loading ? "Loading the catalog…" : "No products yet"}
            </div>
          )}
        </div>

        {/* controls */}
        <div className="mt-10 flex w-full items-center gap-4">
          <button
            type="button"
            onClick={() => goTo(active - 1)}
            aria-label="Previous slide"
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-line bg-card text-ink transition-colors hover:border-gold"
          >
            <ArrowLeft size={16} />
          </button>
          <button
            type="button"
            onClick={() => goTo(active + 1)}
            aria-label="Next slide"
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-line bg-card text-ink transition-colors hover:border-gold"
          >
            <ArrowRight size={16} />
          </button>

          <div className="ml-2 flex items-center gap-2">
            {slides.map((slide, index) => (
              <button
                key={slide.category}
                type="button"
                onClick={() => goTo(index)}
                aria-label={`Go to slide ${index + 1} of ${slides.length}`}
                aria-current={index === active}
                className={`h-2 cursor-pointer rounded-full border-none transition-all ${
                  index === active ? "w-8 bg-gold" : "w-2 bg-line"
                }`}
              />
            ))}
          </div>
        </div>

        <div className="mt-10 grid w-full max-w-[34rem] grid-cols-2 gap-x-8 gap-y-6 border-t border-line pt-8 sm:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label}>
              <p className="m-0 text-2xl font-black text-ink">{stat.value}</p>
              <p className="m-0 mt-1 text-[11px] leading-tight tracking-wide text-muted uppercase">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
        </div>
      </div>
    </section>
  );
}

export default Hero;
