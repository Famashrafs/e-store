import { Link, useLocation } from "react-router-dom";
import { ArrowLeft, ShoppingBag } from "lucide-react";

/**
 * The 404. The numerals are the whole picture: the middle 0 is an oval that
 * matches the two 4s, so it reads as a zero on its own. One of the catalogue's
 * items, a t-shirt, hangs off the bottom edge of that 0 and swings from where
 * it hangs; nothing is drawn over the numerals. Anyone who asked their system
 * for less motion gets the same picture, still.
 */
function HangingShirt() {
  return (
    <svg
      viewBox="0 0 760 600"
      role="img"
      aria-label="A 404 with a t-shirt hanging from the bottom of the middle zero and swinging"
      className="mx-auto block h-auto w-full max-w-[42rem]"
    >
      {/* the numerals */}
      <g fill="var(--color-ink)" fontWeight="900" fontSize="300" textAnchor="middle">
        <text x="120" y="300">
          4
        </text>
        <text x="640" y="300">
          4
        </text>
      </g>
      {/* the middle 0, an oval like the zero in the numerals */}
      <ellipse
        cx="380"
        cy="200"
        rx="80"
        ry="108"
        fill="none"
        stroke="var(--color-ink)"
        strokeWidth="44"
      />

      {/* the shirt hangs off the bottom of the 0 and swings from that point */}
      <g className="hanger-swing">
        <g>
          {/* collar, hooked over the bottom edge */}
          <path
            d="M356 330 Q380 352 404 330"
            fill="none"
            stroke="var(--color-gold)"
            strokeWidth="13"
            strokeLinecap="round"
          />
          {/* the shirt */}
          <path
            d="M344 338 L380 362 L416 338 L456 356 L492 430 L450 450 L458 552 Q380 570 302 552 L310 450 L268 430 L304 356 Z"
            fill="var(--color-gold)"
          />
          {/* neckline and a fold, so it reads as cloth */}
          <path
            d="M344 338 Q380 374 416 338"
            fill="none"
            stroke="var(--color-night)"
            strokeWidth="8"
            strokeLinecap="round"
            opacity="0.4"
          />
          <path
            d="M318 496 Q380 508 442 496"
            fill="none"
            stroke="var(--color-night)"
            strokeWidth="7"
            strokeLinecap="round"
            opacity="0.22"
          />
        </g>
      </g>
    </svg>
  );
}

export default function NotFoundPage() {
  const location = useLocation();

  return (
    <div className="mx-auto w-full max-w-[52rem] px-4 py-14 text-center md:px-8 md:py-20">
      <p className="settle-in m-0 text-[0.6rem] font-bold uppercase tracking-[0.24em] text-gold">
        Page not found
      </p>

      <div className="settle-in mt-6">
        <HangingShirt />
      </div>

      <h1 className="m-0 mt-10 text-[clamp(1.6rem,3vw,2.4rem)] font-black leading-tight tracking-[-0.02em] text-ink">
        This page is off the rack.
      </h1>

      <p className="mx-auto mt-4 max-w-[46ch] text-sm leading-relaxed text-muted">
        The link may be old, or the address may have a typo in it. Nothing is
        wrong with your account, and the catalogue is still where you left it.
      </p>

      <p className="mx-auto mt-3 max-w-[46ch] truncate text-xs text-muted">
        <span className="font-bold uppercase tracking-[0.14em]">You tried</span>{" "}
        <code className="bg-sand px-1.5 py-0.5 text-ink">{location.pathname}</code>
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-2 bg-ink px-6 py-3 text-[0.7rem] font-bold uppercase tracking-[0.18em] text-cream no-underline transition-colors hover:bg-gold hover:text-night"
        >
          <ArrowLeft size={15} />
          Back to home
        </Link>
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 border border-ink px-6 py-3 text-[0.7rem] font-bold uppercase tracking-[0.18em] text-ink no-underline transition-colors hover:bg-sand"
        >
          <ShoppingBag size={15} />
          Browse the shop
        </Link>
      </div>
    </div>
  );
}
