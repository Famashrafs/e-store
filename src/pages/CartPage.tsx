import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Minus, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { useCart } from "../context/CartContext";
import { cartApi } from "../api/cart";
import { cartLineReason, type CartLineAvailability } from "../types";
import { calculateOrderTotals, DISCOUNT_RATE, TAX_RATE } from "../../shared/pricing";
import { imageUrl } from "../lib/imageUrl";

const money = (value: number) =>
  `$${value.toLocaleString("en-US", {
    minimumFractionDigits: value % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;

function CartPage() {
  const { cart, removeFromCart, setQuantity, totalProducts } = useCart();
  const [availability, setAvailability] = useState<
    CartLineAvailability[] | null
  >(null);
  const [checking, setChecking] = useState(false);
  const [refreshToken, setRefreshToken] = useState(0);

  const lines = useMemo(
    () =>
      cart.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
      })),
    [cart]
  );
  const linesKey = lines
    .map((line) => `${line.productId}:${line.quantity}`)
    .join(",");

  // The effect below must not re-run just because the array was rebuilt, so the
  // latest lines travel through a ref and the key decides when to ask.
  const linesRef = useRef(lines);
  linesRef.current = lines;

  useEffect(() => {
    if (linesKey === "") {
      setAvailability(null);
      return;
    }

    let cancelled = false;
    setChecking(true);

    cartApi
      .validate({ items: linesRef.current })
      .then((result) => {
        if (!cancelled) {
          setAvailability(result.lines);
        }
      })
      .catch(() => {
        // A failed check must not block the cart: the order endpoint is the
        // authority, and it refuses an over-stock line on submit.
        if (!cancelled) {
          setAvailability(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setChecking(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [linesKey, refreshToken]);

  // Stock moves while the page sits open in another tab, so a return to this
  // tab re-checks every line.
  useEffect(() => {
    const onFocus = () => setRefreshToken((token) => token + 1);

    window.addEventListener("focus", onFocus);

    return () => window.removeEventListener("focus", onFocus);
  }, []);

  // The same function the API uses to price the order, so the number here is
  // the number the customer is charged.
  const totals = calculateOrderTotals(
    cart.map((item) => ({
      unitPrice: item.product.price,
      quantity: item.quantity,
    }))
  );

  if (cart.length === 0) {
    return (
      <div className="mx-auto w-full max-w-[46rem] px-4 py-16 text-center md:px-8">
        <p className="m-0 text-[0.6rem] font-bold uppercase tracking-[0.24em] text-gold">
          Your bag
        </p>
        <h1 className="m-0 mt-3 text-[clamp(1.8rem,3vw,2.6rem)] font-black tracking-[-0.02em] text-ink">
          Nothing in the bag yet.
        </h1>
        <p className="mx-auto mt-4 max-w-[42ch] text-sm leading-relaxed text-muted">
          Everything you add waits here, and the price you see is the price at
          checkout.
        </p>
        <Link
          to="/shop"
          className="mt-8 inline-flex items-center gap-2 bg-ink px-7 py-3.5 text-[0.7rem] font-bold uppercase tracking-[0.18em] text-cream no-underline transition-colors hover:bg-gold hover:text-night"
        >
          Browse the shop <ArrowRight size={15} />
        </Link>
      </div>
    );
  }

  const blockedLines = (availability ?? []).filter((line) => !line.ok);

  return (
    <div className="mx-auto w-full max-w-[84rem] px-4 py-12 md:px-8">
      <p className="m-0 text-[0.6rem] font-bold uppercase tracking-[0.24em] text-gold">
        Your bag
      </p>
      <h1 className="m-0 mt-3 text-[clamp(1.8rem,3vw,2.6rem)] font-black leading-tight tracking-[-0.02em] text-ink">
        {totalProducts} {totalProducts === 1 ? "item" : "items"}
      </h1>
      <span aria-hidden="true" className="mt-5 block h-0.5 w-16 bg-gold" />

      <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        {/* lines */}
        <ul className="m-0 flex list-none flex-col gap-4 p-0">
          {cart.map((item) => {
            const line = availability?.find(
              (entry) => entry.productId === item.productId
            );
            const problem = line && !line.ok ? line : null;

            return (
              <li
                key={item.productId}
                className={`border ${
                  problem ? "border-sale bg-sale/5" : "border-line bg-card"
                }`}
              >
                <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:gap-5">
                  <Link
                    to={`/product/${item.productId}`}
                    className="block shrink-0 no-underline"
                  >
                    <img
                      src={imageUrl(item.product.image, "small")}
                      alt={item.product.name}
                      className="h-24 w-24 object-cover sm:h-28 sm:w-28"
                    />
                  </Link>

                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/product/${item.productId}`}
                      className="no-underline"
                    >
                      <h2 className="m-0 truncate text-base font-bold text-ink hover:text-gold">
                        {item.product.name}
                      </h2>
                    </Link>
                    <p className="m-0 mt-1 text-xs font-bold uppercase tracking-[0.14em] text-muted">
                      {item.product.brand}
                    </p>
                    <p className="m-0 mt-2 text-sm text-muted">
                      {money(item.product.price)} each
                    </p>

                    {problem ? (
                      <div className="mt-3">
                        <p role="alert" className="m-0 text-sm font-bold text-sale">
                          {cartLineReason(problem)}
                          {problem.name ? ` of ${problem.name}` : ""}
                        </p>
                        {problem.available > 0 ? (
                          <button
                            type="button"
                            onClick={() =>
                              setQuantity(item.productId, problem.available)
                            }
                            className="mt-2 cursor-pointer border border-sale bg-transparent px-3 py-1 text-xs font-bold text-sale"
                          >
                            Reduce to {problem.available}
                          </button>
                        ) : null}
                      </div>
                    ) : null}
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                    <div className="flex items-center border border-line">
                      <button
                        type="button"
                        onClick={() =>
                          setQuantity(item.productId, item.quantity - 1)
                        }
                        aria-label={`Decrease quantity of ${item.product.name}`}
                        className="flex h-9 w-9 cursor-pointer items-center justify-center border-none bg-transparent text-ink"
                      >
                        <Minus size={14} />
                      </button>
                      <span className="min-w-8 text-center text-sm font-bold text-ink">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setQuantity(item.productId, item.quantity + 1)
                        }
                        aria-label={`Increase quantity of ${item.product.name}`}
                        className="flex h-9 w-9 cursor-pointer items-center justify-center border-none bg-transparent text-ink"
                      >
                        <Plus size={14} />
                      </button>
                    </div>

                    <p className="m-0 text-base font-black text-ink sm:order-first">
                      {money(item.product.price * item.quantity)}
                    </p>

                    <button
                      type="button"
                      onClick={() => removeFromCart(item.productId)}
                      aria-label={`Remove ${item.product.name}`}
                      className="flex cursor-pointer items-center gap-1.5 border-none bg-transparent p-0 text-xs font-bold uppercase tracking-[0.14em] text-muted hover:text-sale"
                    >
                      <Trash2 size={15} />
                      Remove
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        {/* summary */}
        <aside className="border border-line bg-sand p-6 lg:sticky lg:top-28">
          <h2 className="m-0 text-[0.65rem] font-bold uppercase tracking-[0.18em] text-muted">
            Order summary
          </h2>

          <dl className="m-0 mt-5 flex flex-col gap-2.5 text-sm">
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-muted">
                Subtotal · {totalProducts}{" "}
                {totalProducts === 1 ? "item" : "items"}
              </dt>
              <dd className="m-0 font-bold text-ink">{money(totals.subtotal)}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-muted">
                Discount · {Math.round(DISCOUNT_RATE * 100)}%
              </dt>
              <dd className="m-0 font-bold text-success">
                -{money(totals.discount)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-muted">
                Tax · {Math.round(TAX_RATE * 100)}% after discount
              </dt>
              <dd className="m-0 font-bold text-ink">{money(totals.tax)}</dd>
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-3 border-t border-line pt-4">
              <dt className="text-sm font-bold uppercase tracking-[0.14em] text-ink">
                Total
              </dt>
              <dd className="m-0 text-xl font-black text-ink">
                {money(totals.total)}
              </dd>
            </div>
          </dl>

          {checking ? (
            <p className="m-0 mt-4 text-xs text-muted">Checking stock…</p>
          ) : null}

          {blockedLines.length > 0 ? (
            <div className="mt-5">
              <p role="alert" className="m-0 text-sm font-bold text-sale">
                Some items are no longer available. Fix the marked lines to
                check out.
              </p>
              <p className="m-0 mt-2 text-xs text-muted">
                Your bag is kept, and nothing has been charged.
              </p>
            </div>
          ) : (
            <Link
              to="/checkout"
              className="mt-6 flex items-center justify-center gap-2 bg-ink px-6 py-3.5 text-[0.7rem] font-bold uppercase tracking-[0.18em] text-cream no-underline transition-colors hover:bg-gold hover:text-night"
            >
              Checkout · {money(totals.total)} <ArrowRight size={15} />
            </Link>
          )}

          <Link
            to="/shop"
            className="mt-3 block text-center text-xs font-bold uppercase tracking-[0.14em] text-ink underline underline-offset-4 hover:text-gold"
          >
            Keep shopping
          </Link>

          <p className="m-0 mt-5 flex items-start gap-2 text-xs leading-relaxed text-muted">
            <ShieldCheck size={14} aria-hidden="true" className="mt-0.5 shrink-0" />
            No payment is taken in this store yet. An order is saved as pending
            and its stock is reserved.
          </p>
        </aside>
      </div>
    </div>
  );
}

export default CartPage;
