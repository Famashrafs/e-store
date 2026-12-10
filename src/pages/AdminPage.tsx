import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { adminApi } from "../api/admin";
import ProductForm from "../components/ProductForm";
import { ApiError } from "../api/http";
import type { Order, Product } from "../types";

type LoadState = "loading" | "ready" | "signed-out" | "forbidden" | "error";

function messageFrom(caught: unknown, fallback: string): string {
  if (caught instanceof ApiError) {
    return caught.fields[0]?.message ?? caught.message;
  }

  return caught instanceof Error ? caught.message : fallback;
}

function AdminPage() {
  const [state, setState] = useState<LoadState>("loading");
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const [savingId, setSavingId] = useState<number | null>(null);
  const [savedId, setSavedId] = useState<number | null>(null);
  const [rowError, setRowError] = useState<{ id: number; message: string } | null>(
    null
  );
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [orderError, setOrderError] = useState<string | null>(null);
  // "new" opens the blank form, a product opens it filled in, null closes it.
  const [editing, setEditing] = useState<Product | "new" | null>(null);

  const load = useCallback(async () => {
    setState("loading");

    try {
      const [loadedProducts, loadedOrders] = await Promise.all([
        adminApi.products(),
        adminApi.orders(),
      ]);

      setProducts(loadedProducts);
      setOrders(loadedOrders.orders);
      setDrafts(
        Object.fromEntries(
          loadedProducts.map((product) => [product.id, String(product.stock)])
        )
      );
      setState("ready");
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) {
        setState("signed-out");
        return;
      }

      if (caught instanceof ApiError && caught.status === 403) {
        setState("forbidden");
        return;
      }

      setState("error");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function saveStock(product: Product) {
    const raw = drafts[product.id] ?? String(product.stock);
    const next = Number(raw);

    if (!Number.isInteger(next) || next < 0) {
      setRowError({ id: product.id, message: "Enter a whole number of units" });
      return;
    }

    setRowError(null);
    setSavingId(product.id);
    setSavedId(null);

    try {
      const updated = await adminApi.setStock(product.id, next);

      setProducts((current) =>
        current.map((item) => (item.id === updated.id ? updated : item))
      );
      setDrafts((current) => ({ ...current, [updated.id]: String(updated.stock) }));
      setSavedId(updated.id);
    } catch (caught) {
      setRowError({ id: product.id, message: messageFrom(caught, "Could not save") });
    } finally {
      setSavingId(null);
    }
  }

  async function cancelOrder(order: Order) {
    setOrderError(null);
    setCancellingId(order.id);

    try {
      const { order: updated } = await adminApi.cancelOrder(order.id);

      setOrders((current) =>
        current.map((item) => (item.id === updated.id ? updated : item))
      );
      setConfirmingId(null);
      // The units went back into stock, so re-read the catalog numbers.
      const refreshed = await adminApi.products();
      setProducts(refreshed);
      setDrafts(
        Object.fromEntries(
          refreshed.map((product) => [product.id, String(product.stock)])
        )
      );
    } catch (caught) {
      setOrderError(messageFrom(caught, "Could not cancel the order"));
    } finally {
      setCancellingId(null);
    }
  }

  if (state === "loading") {
    return (
      <div className="mx-auto max-w-[80rem] px-6 py-16">
        <p className="text-muted">Loading the dashboard…</p>
      </div>
    );
  }

  if (state === "signed-out" || state === "forbidden") {
    return (
      <div className="mx-auto max-w-[40rem] px-6 py-16">
        <h1 className="m-0 text-[clamp(1.8rem,3vw,2.4rem)] font-black tracking-[-0.02em] text-ink">
          {state === "signed-out" ? "Sign in first" : "Not an admin account"}
        </h1>
        <p className="mt-3 text-muted">
          {state === "signed-out"
            ? "The dashboard needs a signed-in admin account."
            : "This account can shop, but it cannot change stock or cancel orders."}
        </p>
        <p className="mt-6">
          <Link
            to={state === "signed-out" ? "/login" : "/"}
            className="text-sm font-bold uppercase tracking-[0.14em] text-ink underline decoration-gold decoration-2 underline-offset-[6px]"
          >
            {state === "signed-out" ? "Sign in" : "Back to the store"}
          </Link>
        </p>
      </div>
    );
  }

  if (state === "error") {
    return (
      <div className="mx-auto max-w-[40rem] px-6 py-16">
        <h1 className="m-0 text-[clamp(1.8rem,3vw,2.4rem)] font-black tracking-[-0.02em] text-ink">
          The dashboard did not load
        </h1>
        <p className="mt-3 text-muted">
          The API did not answer. Check that the server is running, then try
          again.
        </p>
        <button
          type="button"
          onClick={() => void load()}
          className="mt-6 cursor-pointer border-none bg-ink px-5 py-2.5 text-xs font-bold uppercase tracking-[0.14em] text-cream"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[80rem] px-6 py-12">
      <h1 className="m-0 text-[clamp(1.9rem,3.4vw,2.8rem)] font-black tracking-[-0.03em] text-ink">
        Dashboard
      </h1>
      <p className="m-0 mt-2 text-sm text-muted">
        Add or edit a product, set its stock, and cancel an order to put its
        units back.
      </p>

      <section aria-labelledby="stock-heading" className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="stock-heading"
            className="m-0 text-[0.7rem] font-bold uppercase tracking-[0.22em] text-muted"
          >
            Products · {products.length}
          </h2>
          <button
            type="button"
            onClick={() => setEditing("new")}
            className="cursor-pointer border border-ink bg-ink px-4 py-2 text-[0.65rem] font-bold uppercase tracking-[0.14em] text-cream transition-colors hover:bg-gold hover:text-night"
          >
            Add product
          </button>
        </div>

        {editing !== null ? (
          <ProductForm
            key={editing === "new" ? "new" : editing.id}
            product={editing === "new" ? null : editing}
            onCancel={() => setEditing(null)}
            onSaved={(saved) => {
              setProducts((current) => {
                const exists = current.some((item) => item.id === saved.id);

                return exists
                  ? current.map((item) => (item.id === saved.id ? saved : item))
                  : [saved, ...current];
              });
              setDrafts((current) => ({
                ...current,
                [saved.id]: String(saved.stock),
              }));
              setEditing(null);
              setSavedId(saved.id);
            }}
          />
        ) : null}

        <ul className="m-0 mt-4 list-none p-0">
          {products.map((product) => (
            <li
              key={product.id}
              className="flex flex-wrap items-center gap-3 border-b border-line py-3"
            >
              <div className="min-w-[12rem] flex-1">
                <p className="m-0 text-sm font-bold text-ink">{product.name}</p>
                <p className="m-0 text-[0.65rem] font-bold uppercase tracking-[0.16em] text-muted">
                  {product.brand} · {product.category}
                </p>
              </div>

              <span className="w-16 text-sm text-ink">${product.price}</span>

              <label className="sr-only" htmlFor={`stock-${product.id}`}>
                Stock for {product.name}
              </label>
              <input
                id={`stock-${product.id}`}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={drafts[product.id] ?? String(product.stock)}
                // Select the whole number on focus and on click, so typing a
                // new quantity replaces it instead of appending to it.
                onFocus={(event) => event.currentTarget.select()}
                onClick={(event) => event.currentTarget.select()}
                onChange={(event) => {
                  setDrafts((current) => ({
                    ...current,
                    [product.id]: event.target.value,
                  }));
                  setSavedId(null);
                }}
                className="h-9 w-20 border border-line bg-card px-2 text-sm text-ink focus:border-ink focus:outline-none"
              />

              <button
                type="button"
                onClick={() => setEditing(product)}
                className="h-9 cursor-pointer border border-line bg-transparent px-3 text-[0.65rem] font-bold uppercase tracking-[0.12em] text-ink transition-colors hover:border-ink"
              >
                Edit
              </button>

              <button
                type="button"
                onClick={() => void saveStock(product)}
                disabled={savingId === product.id}
                className="h-9 cursor-pointer border-none bg-ink px-4 text-[0.7rem] font-bold uppercase tracking-[0.12em] text-cream disabled:cursor-default disabled:opacity-60"
              >
                {savingId === product.id ? "Saving…" : "Save"}
              </button>

              {savedId === product.id ? (
                <span role="status" className="text-xs font-bold text-success">
                  Saved
                </span>
              ) : null}

              {rowError !== null && rowError.id === product.id ? (
                <span role="alert" className="text-xs font-bold text-sale">
                  {rowError.message}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="orders-heading" className="mt-12">
        <h2
          id="orders-heading"
          className="m-0 text-[0.7rem] font-bold uppercase tracking-[0.22em] text-muted"
        >
          Orders · {orders.length}
        </h2>

        {orderError !== null ? (
          <p role="alert" className="mt-3 text-sm font-bold text-sale">
            {orderError}
          </p>
        ) : null}

        {orders.length === 0 ? (
          <p className="mt-4 text-sm text-muted">No orders yet.</p>
        ) : (
          <ul className="m-0 mt-4 list-none p-0">
            {orders.map((order) => (
              <li
                key={order.id}
                className="flex flex-wrap items-center gap-3 border-b border-line py-3"
              >
                <div className="min-w-[12rem] flex-1">
                  <p className="m-0 text-sm font-bold text-ink">
                    #{order.id.slice(-6)}
                  </p>
                  <p className="m-0 text-[0.65rem] font-bold uppercase tracking-[0.16em] text-muted">
                    {new Date(order.createdAt).toLocaleString()} ·{" "}
                    {order.items.reduce((sum, item) => sum + item.quantity, 0)}{" "}
                    units
                  </p>
                  <p className="m-0 mt-0.5 text-xs text-muted">
                    {order.shippingAddress
                      ? `Ships to ${order.shippingAddress.fullName} · ${order.shippingAddress.city}`
                      : "No address on this order"}
                  </p>
                </div>

                <span className="w-20 text-sm text-ink">${order.totals.total}</span>

                <span
                  className={`w-24 text-[0.65rem] font-bold uppercase tracking-[0.14em] ${
                    order.status === "cancelled" ? "text-sale" : "text-success"
                  }`}
                >
                  {order.status}
                </span>

                {order.status === "cancelled" ? null : confirmingId === order.id ? (
                  <span className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void cancelOrder(order)}
                      disabled={cancellingId === order.id}
                      className="h-9 cursor-pointer border-none bg-sale px-4 text-[0.7rem] font-bold uppercase tracking-[0.12em] text-cream disabled:cursor-default disabled:opacity-60"
                    >
                      {cancellingId === order.id ? "Cancelling…" : "Yes, cancel"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmingId(null)}
                      className="h-9 cursor-pointer border border-line bg-transparent px-4 text-[0.7rem] font-bold uppercase tracking-[0.12em] text-ink"
                    >
                      Keep
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmingId(order.id)}
                    className="h-9 cursor-pointer border border-line bg-transparent px-4 text-[0.7rem] font-bold uppercase tracking-[0.12em] text-ink"
                  >
                    Cancel order
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default AdminPage;
