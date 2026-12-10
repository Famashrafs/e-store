import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Package } from "lucide-react";
import { ordersApi } from "../api/orders";
import { ApiError } from "../api/http";
import { useAuth } from "../context/AuthContext";
import { orderNumber } from "../lib/orderNumber";
import type { Order } from "../types";

const money = (value: number) =>
  `$${value.toLocaleString("en-US", {
    minimumFractionDigits: value % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;

const labelClass =
  "text-[0.65rem] font-bold uppercase tracking-[0.18em] text-muted";

/**
 * One order, opened from the account page: what was bought, where it went and
 * what it cost. A customer's own order is the only thing this can show, since
 * the API answers for the signed-in account only.
 */
export default function OrderPage() {
  const { id = "" } = useParams();
  const { user, loading: authLoading } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) {
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError("");

    ordersApi
      .get(id)
      .then(({ order: found }) => {
        if (!cancelled) {
          setOrder(found);
        }
      })
      .catch((cause: unknown) => {
        if (cancelled) {
          return;
        }

        setError(
          cause instanceof ApiError && cause.status === 404
            ? "That order is not on this account."
            : "We could not load this order just now."
        );
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  const items = order
    ? order.items.reduce((sum, item) => sum + item.quantity, 0)
    : 0;

  return (
    <div className="mx-auto w-full max-w-[46rem] px-4 py-16 md:px-8">
      <Link
        to="/account"
        className="inline-flex items-center gap-2 text-[0.65rem] font-bold uppercase tracking-[0.18em] text-muted no-underline hover:text-gold"
      >
        <ArrowLeft size={14} /> Back to your account
      </Link>

      {authLoading || loading ? (
        <p className="m-0 mt-8 text-sm text-muted">Loading your order…</p>
      ) : !user ? (
        <>
          <h1 className="m-0 mt-6 text-[clamp(1.8rem,3vw,2.6rem)] font-black leading-tight tracking-[-0.02em] text-ink">
            Sign in to see this order
          </h1>
          <p className="mt-4 max-w-[46ch] text-sm leading-relaxed text-muted">
            Orders belong to the account that placed them.
          </p>
          <Link
            to="/login"
            className="mt-6 inline-block bg-ink px-6 py-3 text-[0.7rem] font-bold uppercase tracking-[0.18em] text-cream no-underline hover:bg-gold hover:text-night"
          >
            Sign in
          </Link>
        </>
      ) : error ? (
        <>
          <h1 className="m-0 mt-6 text-[clamp(1.8rem,3vw,2.6rem)] font-black leading-tight tracking-[-0.02em] text-ink">
            {error}
          </h1>
          <Link
            to="/account"
            className="mt-6 inline-block bg-ink px-6 py-3 text-[0.7rem] font-bold uppercase tracking-[0.18em] text-cream no-underline hover:bg-gold hover:text-night"
          >
            See your orders
          </Link>
        </>
      ) : order ? (
        <>
          <p className="m-0 mt-6 text-[0.6rem] font-bold uppercase tracking-[0.24em] text-gold">
            Order
          </p>
          <div className="mt-2 flex flex-wrap items-baseline gap-x-4 gap-y-2">
            <h1 className="m-0 text-[clamp(1.8rem,3vw,2.6rem)] font-black leading-tight tracking-[-0.02em] text-ink">
              {orderNumber(order)}
            </h1>
            <span className="bg-sand px-2.5 py-1 text-[0.6rem] font-bold uppercase tracking-[0.16em] text-ink">
              {order.status}
            </span>
          </div>
          <p className="m-0 mt-2 text-sm text-muted">
            Placed{" "}
            {new Date(order.createdAt).toLocaleDateString(undefined, {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}{" "}
            · {items} item{items === 1 ? "" : "s"}
          </p>

          <section className="mt-8 border border-line bg-card p-6">
            <h2 className={`m-0 ${labelClass}`}>What you ordered</h2>
            <ul className="m-0 mt-4 flex list-none flex-col gap-4 p-0">
              {order.items.map((item) => (
                <li key={item.productId} className="flex items-center gap-4">
                  <img
                    src={item.image}
                    alt=""
                    className="h-16 w-16 shrink-0 object-cover"
                  />
                  <span className="min-w-0 flex-1">
                    <Link
                      to={`/product/${item.productId}`}
                      className="block truncate font-bold text-ink no-underline hover:text-gold"
                    >
                      {item.name}
                    </Link>
                    <span className="text-xs text-muted">
                      {money(item.unitPrice)} × {item.quantity}
                    </span>
                  </span>
                  <span className="shrink-0 font-bold text-ink">
                    {money(item.lineTotal)}
                  </span>
                </li>
              ))}
            </ul>

            <dl className="m-0 mt-6 flex flex-col gap-2.5 border-t border-line pt-4 text-sm">
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-muted">Subtotal</dt>
                <dd className="m-0 font-bold text-ink">
                  {money(order.totals.subtotal)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-muted">Discount</dt>
                <dd className="m-0 font-bold text-success">
                  -{money(order.totals.discount)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-muted">Tax</dt>
                <dd className="m-0 font-bold text-ink">
                  {money(order.totals.tax)}
                </dd>
              </div>
              <div className="mt-1 flex items-baseline justify-between gap-3 border-t border-line pt-3">
                <dt className="text-sm font-bold uppercase tracking-[0.14em] text-ink">
                  Total
                </dt>
                <dd className="m-0 text-lg font-black text-ink">
                  {money(order.totals.total)}
                </dd>
              </div>
            </dl>
          </section>

          {order.shippingAddress ? (
            <section className="mt-6 border border-line bg-sand/50 p-6">
              <h2 className={`m-0 ${labelClass}`}>Shipping to</h2>
              <address className="mt-3 flex flex-col gap-1 text-sm not-italic text-ink">
                <span className="font-bold">{order.shippingAddress.fullName}</span>
                <span>{order.shippingAddress.street}</span>
                <span>
                  {order.shippingAddress.city}, {order.shippingAddress.postalCode}
                </span>
                <span>{order.shippingAddress.phone}</span>
                {order.shippingAddress.notes ? (
                  <span className="mt-1 text-xs text-muted">
                    Note for the courier: {order.shippingAddress.notes}
                  </span>
                ) : null}
              </address>
            </section>
          ) : null}

          <p className="m-0 mt-6 flex items-start gap-2 text-xs leading-relaxed text-muted">
            <Package size={14} aria-hidden="true" className="mt-0.5 shrink-0" />
            No payment was processed for this order. It is saved as{" "}
            {order.status}.
          </p>
        </>
      ) : null}
    </div>
  );
}
