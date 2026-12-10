import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Check, Heart, ImageUp, LogOut, ShoppingBag, Trash2 } from "lucide-react";
import Avatar from "../components/Avatar";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../api/auth";
import { AvatarFileError, readAvatarFile } from "../lib/avatar";
import { ordersApi } from "../api/orders";
import type { Order } from "../types";
import { orderNumber } from "../lib/orderNumber";

const labelClass =
  "text-[0.65rem] font-bold uppercase tracking-[0.18em] text-muted";
const fieldClass =
  "w-full border border-line bg-card px-3 py-2.5 text-base text-ink placeholder:text-muted/70 focus:border-ink focus:outline-none";

/** A signed-out visitor gets the same page shape with a way back in. */
function SignedOutPanel() {
  return (
    <div className="mx-auto w-full max-w-[46rem] px-4 py-16 md:px-8">
      <p className="m-0 text-[0.6rem] font-bold uppercase tracking-[0.24em] text-gold">
        My account
      </p>
      <h1 className="m-0 mt-3 text-[clamp(1.8rem,3vw,2.6rem)] font-black leading-tight tracking-[-0.02em] text-ink">
        Sign in to see your details
      </h1>
      <span aria-hidden="true" className="mt-5 block h-0.5 w-16 bg-gold" />
      <p className="mt-5 max-w-[46ch] text-sm leading-relaxed text-muted">
        Your picture and name live on your account, so they follow you from
        device to device.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          to="/login"
          className="bg-ink px-7 py-3 text-[0.7rem] font-bold uppercase tracking-[0.18em] text-cream no-underline transition-colors hover:bg-gold hover:text-ink"
        >
          Sign in
        </Link>
        <Link
          to="/shop"
          className="border border-ink px-7 py-3 text-[0.7rem] font-bold uppercase tracking-[0.18em] text-ink no-underline transition-colors hover:bg-sand"
        >
          Keep shopping
        </Link>
      </div>
    </div>
  );
}

function AccountPage() {
  const { user, loading, signOut, updateProfile } = useAuth();
  const fileInput = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Order history is read once per session so the page can list it. A failed
  // read hides the section rather than blocking the profile form.
  useEffect(() => {
    if (!user) {
      setOrders(null);
      return;
    }

    let cancelled = false;

    ordersApi
      .list()
      .then((result) => {
        if (!cancelled) {
          setOrders(result.orders);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setOrders([]);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  // The account page always starts from what the session holds.
  useEffect(() => {
    setName(user?.name ?? "");
    setAvatarUrl(user?.avatarUrl ?? null);
  }, [user?.id, user?.name, user?.avatarUrl]);

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-[80rem] px-4 py-16 md:px-8">
        <p className="text-sm text-muted">Loading your account…</p>
      </div>
    );
  }

  if (!user) {
    return <SignedOutPanel />;
  }

  const dirty = name.trim() !== user.name || avatarUrl !== (user.avatarUrl ?? null);

  async function pickPicture(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file) {
      return;
    }

    setError(null);
    setSaved(false);

    try {
      setAvatarUrl(await readAvatarFile(file));
    } catch (cause) {
      setError(
        cause instanceof AvatarFileError
          ? cause.message
          : "That picture could not be used."
      );
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setSaved(false);

    try {
      await updateProfile({ name: name.trim(), avatarUrl });
      setSaved(true);
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.fields[0]?.message ?? cause.message
          : "Your details could not be saved."
      );
    } finally {
      setSaving(false);
    }
  }

  const firstName = user.name.trim().split(/\s+/)[0] || "there";

  return (
    <div className="mx-auto w-full max-w-[80rem] px-4 py-12 md:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="m-0 text-[0.6rem] font-bold uppercase tracking-[0.24em] text-gold">
            My account
          </p>
          <h1 className="m-0 mt-3 text-[clamp(1.9rem,3.2vw,2.8rem)] font-black leading-tight tracking-[-0.02em] text-ink">
            Hello, {firstName}.
          </h1>
          <span aria-hidden="true" className="mt-5 block h-0.5 w-16 bg-gold" />
        </div>
        <p className="m-0 max-w-[38ch] text-sm leading-relaxed text-muted">
          Your picture and name appear in the header everywhere on the store.
        </p>
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <form
          onSubmit={save}
          className="border border-line bg-card p-6 md:p-8"
          aria-label="Profile details"
        >
          <div className="flex flex-wrap items-center gap-6">
            <Avatar name={name || user.name} avatarUrl={avatarUrl} size={96} />
            <div className="min-w-0">
              <p className="m-0 text-sm font-bold text-ink">Profile picture</p>
              <p className="m-0 mt-1 max-w-[42ch] text-xs leading-relaxed text-muted">
                A square picture works best. PNG, JPEG or WebP; it is cropped to
                the centre and scaled down before it is saved.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  className="flex cursor-pointer items-center gap-2 border border-ink bg-ink px-4 py-2 text-[0.65rem] font-bold uppercase tracking-[0.16em] text-cream transition-colors hover:bg-gold hover:text-ink"
                >
                  <ImageUp size={15} />
                  Upload photo
                </button>
                {avatarUrl ? (
                  <button
                    type="button"
                    onClick={() => setAvatarUrl(null)}
                    className="flex cursor-pointer items-center gap-2 border border-line bg-transparent px-4 py-2 text-[0.65rem] font-bold uppercase tracking-[0.16em] text-muted transition-colors hover:border-ink hover:text-ink"
                  >
                    <Trash2 size={15} />
                    Remove
                  </button>
                ) : null}
              </div>
              <input
                ref={fileInput}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={pickPicture}
                className="sr-only"
                aria-label="Choose a profile picture"
              />
            </div>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2">
            <label className="flex flex-col gap-2">
              <span className={labelClass}>Name</span>
              <input
                type="text"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setSaved(false);
                }}
                maxLength={80}
                className={fieldClass}
                autoComplete="name"
                required
              />
            </label>
            <label className="flex flex-col gap-2">
              <span className={labelClass}>Email</span>
              <input
                type="email"
                value={user.email}
                readOnly
                className={`${fieldClass} cursor-not-allowed bg-sand/60 text-muted`}
              />
            </label>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="submit"
              disabled={saving || !dirty}
              className="cursor-pointer border border-ink bg-ink px-7 py-3 text-[0.7rem] font-bold uppercase tracking-[0.18em] text-cream transition-colors hover:bg-gold hover:text-ink disabled:cursor-not-allowed disabled:border-line disabled:bg-line disabled:text-muted"
            >
              {saving ? "Saving…" : "Save changes"}
            </button>
            {saved ? (
              <span
                role="status"
                className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-success"
              >
                <Check size={15} />
                Saved
              </span>
            ) : null}
          </div>

          {error ? (
            <p role="alert" className="m-0 mt-4 text-sm text-sale">
              {error}
            </p>
          ) : null}
        </form>

        <div className="flex flex-col gap-6">
          <section className="border border-line bg-card p-6">
            <h2 className="m-0 text-[0.65rem] font-bold uppercase tracking-[0.18em] text-muted">
              Shortcuts
            </h2>
            <ul className="m-0 mt-4 flex list-none flex-col gap-1 p-0">
              <li>
                <Link
                  to="/wishlist"
                  className="flex items-center gap-3 border-b border-line py-3 text-sm font-bold text-ink no-underline transition-colors hover:text-gold"
                >
                  <Heart size={17} />
                  Saved items
                </Link>
              </li>
              <li>
                <Link
                  to="/cart"
                  className="flex items-center gap-3 border-b border-line py-3 text-sm font-bold text-ink no-underline transition-colors hover:text-gold"
                >
                  <ShoppingBag size={17} />
                  Your bag
                </Link>
              </li>
              <li>
                <Link
                  to="/shop"
                  className="flex items-center gap-3 py-3 text-sm font-bold text-ink no-underline transition-colors hover:text-gold"
                >
                  <ShoppingBag size={17} />
                  Continue shopping
                </Link>
              </li>
            </ul>
          </section>

          {orders && orders.length > 0 ? (
            <section className="border border-line bg-card p-6">
              <h2 className="m-0 text-[0.65rem] font-bold uppercase tracking-[0.18em] text-muted">
                Your orders
              </h2>
              <ul className="m-0 mt-4 flex list-none flex-col gap-3 p-0">
                {orders.slice(0, 5).map((order) => {
                  const items = order.items.reduce(
                    (sum, item) => sum + item.quantity,
                    0
                  );

                  return (
                    <li
                      key={order.id}
                      className="border-b border-line pb-3 text-sm last:border-b-0 last:pb-0"
                    >
                      <Link
                        to={`/account/orders/${order.id}`}
                        className="flex items-start justify-between gap-3 no-underline"
                      >
                      <span className="min-w-0">
                        <span className="block truncate font-bold text-ink">
                          {orderNumber(order)}
                        </span>
                        <span className="text-xs text-muted">
                          {new Date(order.createdAt).toLocaleDateString()} ·{" "}
                          {items} item{items === 1 ? "" : "s"}
                        </span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="block font-bold text-ink">
                          ${order.totals.total}
                        </span>
                        <span className="text-xs uppercase tracking-[0.12em] text-muted">
                          {order.status}
                        </span>
                      </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}

          <section className="border border-line bg-sand/50 p-6">
            <h2 className="m-0 text-[0.65rem] font-bold uppercase tracking-[0.18em] text-muted">
              Signed in as
            </h2>
            <p className="m-0 mt-3 truncate text-sm font-bold text-ink">
              {user.email}
            </p>
            <p className="m-0 mt-1 text-xs uppercase tracking-[0.14em] text-muted">
              {user.role === "admin" ? "Store admin" : "Customer"}
            </p>
            <button
              type="button"
              onClick={() => void signOut()}
              className="mt-5 flex cursor-pointer items-center gap-2 border border-ink bg-transparent px-4 py-2 text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink transition-colors hover:bg-ink hover:text-cream"
            >
              <LogOut size={15} />
              Sign out
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}

export default AccountPage;
