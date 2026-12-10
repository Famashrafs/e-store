import { Link } from "react-router-dom";
import type { Product } from "../types";

/**
 * The brands the catalogue actually carries, counted from the products we
 * sell, so the strip never names a brand a shopper cannot then find.
 *
 * Each brand shows a logo file from public/brand/logos. The files in there are
 * sample marks drawn for this demo, not the real brand artwork: swap the file
 * for the brand's own logo when the shop carries the real thing. A brand with
 * no file falls back to its name set in type.
 */
const LOGO_DIR = "/brand/logos";

function slugFor(brand: string): string {
  return brand
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function logoFor(brand: string): string {
  return `${LOGO_DIR}/${slugFor(brand)}.svg`;
}

function brandsInStock(products: Product[]): string[] {
  const names = new Set<string>();

  products.forEach((product) => {
    if (product.brand) {
      names.add(product.brand);
    }
  });

  return [...names].sort((a, b) => a.localeCompare(b));
}

interface BrandStripProps {
  products: Product[];
}

function BrandStrip({ products }: BrandStripProps) {
  const brands = brandsInStock(products);

  if (brands.length === 0) {
    return null;
  }

  return (
    <section
      aria-label={`${brands.length} brands in the store`}
      className="border-y border-line bg-sand/60 px-6 py-7"
    >
      <ul className="m-0 flex list-none flex-wrap items-center justify-center gap-x-9 gap-y-4 p-0 lg:justify-between">
        {brands.map((brand) => (
          <li key={brand}>
            <Link
              to={`/shop?brand=${encodeURIComponent(brand)}`}
              title={brand}
              className="flex items-center opacity-55 no-underline transition-opacity hover:opacity-100"
            >
              <img
                src={logoFor(brand)}
                alt=""
                aria-hidden="true"
                width={132}
                height={26}
                loading="lazy"
                className="h-[26px] w-auto"
                onError={(event) => {
                  // No file for this brand yet: show the name instead of a
                  // broken image.
                  event.currentTarget.style.display = "none";
                }}
              />
              <span className="sr-only">{brand}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default BrandStrip;
