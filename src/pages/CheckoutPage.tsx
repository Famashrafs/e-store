import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Lock } from "lucide-react";
import { cartApi } from "../api/cart";
import { ApiError } from "../api/http";
import { ordersApi } from "../api/orders";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import {
  cartLineReason,
  type CartLineAvailability,
  type Order,
  type ShippingAddress,
} from "../types";
import {
  emptyAddress,
  validateAddress,
  type AddressErrors,
} from "../lib/addressValidation";
import {
  digitsOnly,
  validateCard,
  yearOptions,
  type CardErrors,
} from "../lib/cardValidation";
import { orderNumber } from "../lib/orderNumber";
import {
  calculateOrderTotals,
  DISCOUNT_RATE,
  TAX_RATE,
} from "../../shared/pricing";

const labelClass =
  "text-[0.65rem] font-bold uppercase tracking-[0.18em] text-muted";

function fieldClass(hasError: boolean): string {
  return `w-full border ${
    hasError ? "border-sale" : "border-line"
  } bg-card px-3 py-2.5 text-base text-ink placeholder:text-muted/60 focus:border-ink focus:outline-none`;
}

function ErrorLine({ message }: { message?: string }) {
  if (!message) {
    return null;
  }

  return (
    <p role="alert" className="m-0 mt-1.5 text-xs font-bold text-sale">
      {message}
    </p>
  );
}

/**
 * The card face the form fills in, so the customer sees what they typed. It
 * tilts a little towards the pointer, and the glass sweep he made for the
 * brand images crosses it once on hover (same rule, `.glass-sweep`). With
 * reduced motion neither happens; the card still shows every value.
 */
const money = (value: number) =>
  `$${value.toLocaleString("en-US", {
    minimumFractionDigits: value % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;

function CardPreview({
  number,
  holder,
  month,
  year,
  cvv,
  showBack,
}: {
  number: string;
  holder: string;
  month: string;
  year: string;
  cvv: string;
  showBack: boolean;
}) {
  // The card leans very slightly towards the pointer. The only shine is the
  // brand-image sweep, reused as is: one translucent panel that slides across
  // the face once on hover.
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  function trackPointer(event: React.MouseEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * 100;
    const y = ((event.clientY - box.top) / box.height) * 100;

    setTilt({ x: -(y - 50) / 22, y: (x - 50) / 22 });
  }

  function resetPointer() {
    setTilt({ x: 0, y: 0 });
  }

  return (
    <div
      className="relative w-full max-w-[360px]"
      style={{ perspective: "1100px" }}
      onMouseMove={trackPointer}
      onMouseLeave={resetPointer}
      aria-hidden="true"
    >
      <div
        className="relative aspect-[1.586] w-full max-w-[26rem] transition-transform duration-200 ease-out motion-reduce:transition-none"
        style={{
          transformStyle: "preserve-3d",
          transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
        }}
      >
        {/* front */}
        <div
          className="glass-sweep absolute inset-0 flex flex-col justify-between overflow-hidden rounded-[18px] border border-white/10 bg-card-face p-5 text-on-card shadow-float transition-transform duration-700"
          style={
            {
              transformStyle: "preserve-3d",
              backfaceVisibility: "hidden",
              transform: showBack ? "rotateY(180deg)" : "rotateY(0deg)",
              // the same sweep as the brand images, sized to the card: the
              // panel starts above the face and ends below it, so nothing of
              // it is left sitting on the card once it has crossed
              "--sweep-w": "720px",
              "--sweep-h": "96px",
              "--sweep-from-top": "-280px",
              "--sweep-from-left": "-70px",
              "--sweep-to-top": "400px",
              "--sweep-to-left": "-70px",
              "--sweep-color": "#ffffff",
              "--sweep-opacity": "var(--card-sweep-opacity)",
            } as React.CSSProperties
          }
        >
          {/* one glass reflection, fixed to the face */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "linear-gradient(112deg, rgba(255,255,255,0.17) 0%, rgba(255,255,255,0.06) 16%, rgba(255,255,255,0) 36%, rgba(255,255,255,0) 70%, rgba(255,255,255,0.05) 87%, rgba(255,255,255,0) 100%)",
            }}
          />

          <div className="relative flex items-start justify-between">
            <span className="text-[0.6rem] font-bold uppercase tracking-[0.22em] text-on-card/70">
              Card
            </span>
            {/* the chip: the original image from the old store */}
            <img
              src="/img/card.png"
              alt=""
              draggable={false}
              className="h-7 w-auto select-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.28)]"
            />
          </div>

          <p className="relative m-0 whitespace-nowrap font-mono text-sm font-bold tracking-[0.1em] sm:text-lg sm:tracking-[0.14em]">
            {maskCardNumber(number) || "•••• •••• •••• ••••"}
          </p>

          <div className="relative flex items-end justify-between text-xs">
            <span className="flex flex-col gap-1">
              <span className="text-[0.5rem] uppercase tracking-[0.2em] text-on-card/55">
                Holder
              </span>
              <span className="uppercase tracking-[0.1em]">
                {holder.trim() || "Card holder"}
              </span>
            </span>
            <span className="flex flex-col items-end gap-1">
              <span className="text-[0.5rem] uppercase tracking-[0.2em] text-on-card/55">
                Expires
              </span>
              <span className="font-bold tracking-[0.1em]">
                {month || "MM"}/{year || "YY"}
              </span>
            </span>
          </div>
        </div>

        {/* back */}
        <div
          className="absolute inset-0 overflow-hidden rounded-[18px] border border-white/10 bg-card-face transition-transform duration-700"
          style={{
            transformStyle: "preserve-3d",
            backfaceVisibility: "hidden",
            transform: showBack ? "rotateY(0deg)" : "rotateY(-180deg)",
          }}
        >
          <div className="mt-6 h-9 w-full bg-black/50" />
          <div className="mt-5 flex items-center justify-end bg-on-card/90 px-4 py-3">
            <span className="font-mono text-sm font-bold tracking-[0.2em] text-card-face">
              {cvv || "•••"}
            </span>
          </div>
          <p className="mt-4 px-5 text-[0.6rem] leading-relaxed text-on-card/60">
            Three digits on the back of the card. Nothing typed here leaves the
            browser.
          </p>
        </div>
      </div>
    </div>
  );
}

/** A titled block inside the checkout form. */
function FormSection({
  step,
  title,
  children,
}: {
  step: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border-b border-line pb-8 last:border-b-0 last:pb-0">
      <h2 className="m-0 flex items-baseline gap-3 text-[0.65rem] font-bold uppercase tracking-[0.18em] text-muted">
        <span className="text-gold">{step}</span>
        {title}
      </h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function CheckoutPage() {
  const { cart, clearCart, totalProducts } = useCart();

  // The same function the cart page and the API use, so the figure on the
  // button is the figure the order is created with.
  const totals = calculateOrderTotals(
    cart.map((item) => ({
      unitPrice: item.product.price,
      quantity: item.quantity,
    }))
  );
  const { user } = useAuth();
  const [address, setAddress] = useState<ShippingAddress>(emptyAddress);
  const [addressErrors, setAddressErrors] = useState<AddressErrors>({});
  const [holderName, setHolderName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [mm, setMm] = useState("");
  const [yy, setYy] = useState("");
  const [cvv, setCvv] = useState("");
  const [showBack, setShowBack] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState<CardErrors>({});
  const [order, setOrder] = useState<Order | null>(null);
  const [availability, setAvailability] = useState<
    CartLineAvailability[] | null
  >(null);
  const [checkingStock, setCheckingStock] = useState(true);

  // The name on the account is the usual ship-to name; the field stays
  // editable and is only filled while it is still empty.
  useEffect(() => {
    const name = user?.name?.trim();

    if (!name) {
      return;
    }

    setAddress((current) =>
      current.fullName.trim() === "" ? { ...current, fullName: name } : current
    );
  }, [user?.name]);

  function setAddressField(field: keyof ShippingAddress, value: string) {
    setAddress((current) => ({ ...current, [field]: value }));
  }

  // A field's red line clears the moment that field is valid again, so an
  // error never sits under a value the customer has already corrected.
  useEffect(() => {
    if (Object.keys(addressErrors).length === 0) return;

    const next = validateAddress(address);

    setAddressErrors((current) => {
      const kept: AddressErrors = {};
      for (const key of Object.keys(current) as (keyof AddressErrors)[]) {
        if (next[key]) {
          kept[key] = current[key];
        }
      }
      return kept;
    });
  }, [address]);

  useEffect(() => {
    if (Object.keys(errors).length === 0) return;

    const next = validateCard({
      holderName,
      cardNumber,
      month: mm,
      year: yy,
      cvv,
    });

    setErrors((current) => {
      const kept: CardErrors = {};
      for (const key of Object.keys(current) as (keyof CardErrors)[]) {
        if (next[key]) {
          kept[key] = current[key];
        }
      }
      return kept;
    });
  }, [holderName, cardNumber, mm, yy, cvv]);

  const linesKey = cart
    .map((item) => `${item.productId}:${item.quantity}`)
    .join(",");

  // Stock is checked before the payment form is shown, so a cart that went
  // stale is caught here instead of at submit. Submit still re-checks: the
  // order endpoint reserves stock atomically.
  useEffect(() => {
    if (linesKey === "") {
      setAvailability(null);
      setCheckingStock(false);
      return;
    }

    let cancelled = false;
    setCheckingStock(true);

    cartApi
      .validate({
        items: cart.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
      })
      .then((result) => {
        if (!cancelled) {
          setAvailability(result.lines);
        }
      })
      .catch(() => {
        // A failed check must not stop the order: submit still validates.
        if (!cancelled) {
          setAvailability(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setCheckingStock(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [linesKey]);

  const blockedLines = (availability ?? []).filter((line) => !line.ok);
  const years = yearOptions();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submitting) {
      return;
    }

    setError("");

    // The order ships somewhere, so the address is checked first: a rejected
    // order should not cost the customer their card typing.
    const shipErrors = validateAddress(address);

    if (Object.keys(shipErrors).length > 0) {
      setAddressErrors(shipErrors);
      return;
    }

    setAddressErrors({});

    // The card fields are required before an order can be placed. The values
    // stay in the browser: the API only receives ids and quantities.
    const cardErrors = validateCard({
      holderName,
      cardNumber,
      month: mm,
      year: yy,
      cvv,
    });

    if (Object.keys(cardErrors).length > 0) {
      setErrors(cardErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);

    try {
      // Only ids and quantities: the API recalculates every price itself.
      const created = await ordersApi.create({
        items: cart.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
        shippingAddress: {
          ...address,
          fullName: address.fullName.trim(),
          phone: address.phone.trim(),
          street: address.street.trim(),
          city: address.city.trim(),
          postalCode: address.postalCode.trim(),
          notes: address.notes.trim(),
        },
      });

      setOrder(created.order);
      clearCart();
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? // The API names the line that failed, e.g. "Only 2 left of White Couch".
            [caught.message, caught.fields[0]?.message]
              .filter(
                (part, index, parts) => part && parts.indexOf(part) === index
              )
              .join(": ")
          : "We could not place your order. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (order) {
    return (
      <div className="mx-auto w-full max-w-[46rem] px-4 py-16 md:px-8">
        <OrderConfirmation order={order} />
      </div>
    );
  }

  const notice = (
    title: string,
    body: string,
    action: { to: string; label: string }
  ) => (
    <div className="mx-auto w-full max-w-[46rem] px-4 py-16 md:px-8">
      <div className="border border-line bg-card p-8">
        <h1 className="m-0 text-2xl font-black tracking-[-0.02em] text-ink">
          {title}
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-muted">{body}</p>
        <Link
          to={action.to}
          className="mt-6 inline-block bg-ink px-6 py-3 text-[0.7rem] font-bold uppercase tracking-[0.18em] text-cream no-underline transition-colors hover:bg-gold hover:text-night"
        >
          {action.label}
        </Link>
      </div>
    </div>
  );

  if (checkingStock && cart.length > 0) {
    return notice(
      "Checking stock…",
      "Confirming every item is still available before payment.",
      { to: "/cart", label: "Back to cart" }
    );
  }

  if (blockedLines.length > 0) {
    return notice(
      "Your cart needs a change",
      blockedLines
        .map(
          (line) =>
            `${line.name ?? "An item"}: ${cartLineReason(line).toLowerCase()}`
        )
        .join(" "),
      { to: "/cart", label: "Back to cart" }
    );
  }

  if (cart.length === 0) {
    return notice(
      "Your cart is empty",
      "Add a product to the cart before checking out.",
      { to: "/", label: "Continue shopping" }
    );
  }

  return (
    <div className="mx-auto w-full max-w-[90rem] px-4 py-12 md:px-8">
      <p className="m-0 text-[0.6rem] font-bold uppercase tracking-[0.24em] text-gold">
        Checkout
      </p>
      <h1 className="m-0 mt-3 text-[clamp(1.9rem,3.2vw,2.8rem)] font-black leading-tight tracking-[-0.02em] text-ink">
        Checkout
      </h1>
      <span aria-hidden="true" className="mt-5 block h-0.5 w-16 bg-gold" />

      <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <form
          onSubmit={handleSubmit}
          className="border border-line bg-card p-6 md:p-8"
          noValidate
        >
          <FormSection step="01" title="Delivery">
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="flex flex-col gap-2">
                <span className={labelClass}>Full name</span>
                <input
                  type="text"
                  value={address.fullName}
                  onChange={(event) =>
                    setAddressField("fullName", event.target.value)
                  }
                  placeholder="Name of the person receiving it"
                  autoComplete="name"
                  aria-invalid={Boolean(addressErrors.fullName)}
                  className={fieldClass(Boolean(addressErrors.fullName))}
                />
                <ErrorLine message={addressErrors.fullName} />
              </label>

              <label className="flex flex-col gap-2">
                <span className={labelClass}>Phone</span>
                <input
                  type="tel"
                  value={address.phone}
                  onChange={(event) =>
                    setAddressField("phone", event.target.value)
                  }
                  placeholder="e.g. 0100 000 0000"
                  autoComplete="tel"
                  aria-invalid={Boolean(addressErrors.phone)}
                  className={fieldClass(Boolean(addressErrors.phone))}
                />
                <ErrorLine message={addressErrors.phone} />
              </label>
            </div>

            <label className="mt-5 flex flex-col gap-2">
              <span className={labelClass}>Street and building</span>
              <input
                type="text"
                value={address.street}
                onChange={(event) =>
                  setAddressField("street", event.target.value)
                }
                placeholder="Street, building, flat"
                autoComplete="street-address"
                aria-invalid={Boolean(addressErrors.street)}
                className={fieldClass(Boolean(addressErrors.street))}
              />
              <ErrorLine message={addressErrors.street} />
            </label>

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <label className="flex flex-col gap-2">
                <span className={labelClass}>City</span>
                <input
                  type="text"
                  value={address.city}
                  onChange={(event) =>
                    setAddressField("city", event.target.value)
                  }
                  placeholder="City"
                  autoComplete="address-level2"
                  aria-invalid={Boolean(addressErrors.city)}
                  className={fieldClass(Boolean(addressErrors.city))}
                />
                <ErrorLine message={addressErrors.city} />
              </label>

              <label className="flex flex-col gap-2">
                <span className={labelClass}>Postal code</span>
                <input
                  type="text"
                  value={address.postalCode}
                  onChange={(event) =>
                    setAddressField("postalCode", event.target.value)
                  }
                  placeholder="Postal code"
                  autoComplete="postal-code"
                  aria-invalid={Boolean(addressErrors.postalCode)}
                  className={fieldClass(Boolean(addressErrors.postalCode))}
                />
                <ErrorLine message={addressErrors.postalCode} />
              </label>
            </div>

            <label className="mt-5 flex flex-col gap-2">
              <span className={labelClass}>Delivery note (optional)</span>
              <textarea
                value={address.notes}
                onChange={(event) =>
                  setAddressField("notes", event.target.value)
                }
                placeholder="Floor, landmark, or a good time to call"
                rows={2}
                maxLength={300}
                aria-invalid={Boolean(addressErrors.notes)}
                className={`${fieldClass(Boolean(addressErrors.notes))} resize-y`}
              />
              <ErrorLine message={addressErrors.notes} />
            </label>
          </FormSection>

          <div className="pt-8">
            <FormSection step="02" title="Payment">
              <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_24rem] xl:items-start">
                <div>
              <label className="flex flex-col gap-2">
                <span className={labelClass}>Name on card</span>
                <input
                  type="text"
                  value={holderName}
                  onChange={(event) => setHolderName(event.target.value)}
                  placeholder="Fam Ashraf"
                  autoComplete="cc-name"
                  aria-invalid={Boolean(errors.holderName)}
                  className={fieldClass(Boolean(errors.holderName))}
                />
                <ErrorLine message={errors.holderName} />
              </label>

              <label className="mt-6 flex flex-col gap-2">
                <span className={labelClass}>Card number</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={cardNumber}
                  onChange={(event) =>
                    setCardNumber(digitsOnly(event.target.value).slice(0, 19))
                  }
                  placeholder="4242 4242 4242 4242"
                  autoComplete="cc-number"
                  aria-invalid={Boolean(errors.cardNumber)}
                  className={fieldClass(Boolean(errors.cardNumber))}
                />
                <ErrorLine message={errors.cardNumber} />
              </label>

              <div className="mt-6 grid grid-cols-3 gap-4">
                <label className="flex flex-col gap-2">
                  <span className={labelClass}>Month</span>
                  <select
                    value={mm}
                    onChange={(event) => setMm(event.target.value)}
                    aria-invalid={Boolean(errors.month)}
                    className={fieldClass(Boolean(errors.month))}
                  >
                    <option value="">MM</option>
                    {Array.from({ length: 12 }, (_, index) =>
                      String(index + 1).padStart(2, "0")
                    ).map((month) => (
                      <option key={month} value={month}>
                        {month}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-2">
                  <span className={labelClass}>Year</span>
                  <select
                    value={yy}
                    onChange={(event) => setYy(event.target.value)}
                    aria-invalid={Boolean(errors.year)}
                    className={fieldClass(Boolean(errors.year))}
                  >
                    <option value="">YY</option>
                    {years.map((year) => (
                      <option key={year} value={year}>
                        {year}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-2">
                  <span className={labelClass}>CVV</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={cvv}
                    onChange={(event) =>
                      setCvv(digitsOnly(event.target.value).slice(0, 4))
                    }
                    onFocus={() => setShowBack(true)}
                    onBlur={() => setShowBack(false)}
                    onMouseEnter={() => setShowBack(true)}
                    onMouseLeave={() => setShowBack(false)}
                    placeholder="123"
                    autoComplete="cc-csc"
                    aria-invalid={Boolean(errors.cvv)}
                    className={fieldClass(Boolean(errors.cvv))}
                  />
                  <ErrorLine message={errors.cvv} />
                </label>
              </div>
              <ErrorLine message={errors.month ?? errors.year} />
                </div>

                {/* The card sits beside the fields it mirrors, so the customer
                    sees what they typed without scrolling back up. */}
                <div className="order-first xl:order-none xl:sticky xl:top-28">
                  <p className="m-0 mb-3 text-[0.6rem] font-bold uppercase tracking-[0.18em] text-muted">
                    Your card
                  </p>
                  <CardPreview
                    number={cardNumber}
                    holder={holderName}
                    month={mm}
                    year={yy}
                    cvv={cvv}
                    showBack={showBack}
                  />
                </div>
              </div>
            </FormSection>
          </div>

          {error ? (
            <p
              role="alert"
              className="m-0 mt-5 bg-sale/10 px-3 py-2.5 text-sm font-bold text-sale"
            >
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="mt-7 w-full cursor-pointer border border-ink bg-ink px-6 py-3.5 text-[0.72rem] font-bold uppercase tracking-[0.18em] text-cream transition-colors hover:bg-gold hover:text-night disabled:cursor-wait disabled:opacity-70"
          >
            {submitting ? "Placing order…" : `Place order · ${money(totals.total)}`}
          </button>

          <p className="m-0 mt-4 flex items-start gap-2 text-xs leading-relaxed text-muted">
            <Lock size={14} aria-hidden="true" className="mt-0.5 shrink-0" />
            No payment is processed and no card detail is sent or stored. The
            order is saved as pending and its stock is reserved.
          </p>
        </form>

        <div className="flex flex-col gap-6">
          <div className="border border-line bg-sand/50 p-6">
            <h2 className="m-0 text-[0.65rem] font-bold uppercase tracking-[0.18em] text-muted">
              Your order
            </h2>
            <ul className="m-0 mt-4 flex list-none flex-col gap-3 p-0">
              {cart.map((item) => (
                <li
                  key={item.productId}
                  className="flex items-start justify-between gap-3 text-sm"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-bold text-ink">
                      {item.product.name}
                    </span>
                    <span className="text-xs text-muted">Qty {item.quantity}</span>
                  </span>
                  <span className="shrink-0 font-bold text-ink">
                    ${item.product.price * item.quantity}
                  </span>
                </li>
              ))}
            </ul>
            <dl className="m-0 mt-4 flex flex-col gap-2.5 border-t border-line pt-4 text-sm">
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-muted">
                  Subtotal · {totalProducts}{" "}
                  {totalProducts === 1 ? "item" : "items"}
                </dt>
                <dd className="m-0 font-bold text-ink">
                  {money(totals.subtotal)}
                </dd>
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
              <div className="mt-1 flex items-baseline justify-between gap-3 border-t border-line pt-3">
                <dt className="text-sm font-bold uppercase tracking-[0.14em] text-ink">
                  Total
                </dt>
                <dd className="m-0 text-lg font-black text-ink">
                  {money(totals.total)}
                </dd>
              </div>
            </dl>
            <Link
              to="/cart"
              className="mt-4 inline-block text-xs font-bold uppercase tracking-[0.16em] text-ink underline underline-offset-4 hover:text-gold"
            >
              Edit cart
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function OrderConfirmation({ order }: { order: Order }) {
  const items = order.items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="border border-line bg-card p-8">
      <p className="m-0 text-[0.6rem] font-bold uppercase tracking-[0.24em] text-gold">
        Order placed
      </p>
      <h1 className="m-0 mt-3 text-2xl font-black tracking-[-0.02em] text-ink">
        Thank you.
      </h1>
      <p className="m-0 mt-4 text-sm text-muted">Order number</p>
      <p className="m-0 text-base font-bold text-ink">{orderNumber(order)}</p>

      <dl className="mt-6 flex flex-col gap-1.5 text-sm text-ink">
        <div className="flex justify-between">
          <dt>Items</dt>
          <dd>{items}</dd>
        </div>
        <div className="flex justify-between">
          <dt>Subtotal</dt>
          <dd>${order.totals.subtotal}</dd>
        </div>
        <div className="flex justify-between">
          <dt>Discount</dt>
          <dd>-${order.totals.discount}</dd>
        </div>
        <div className="flex justify-between">
          <dt>Tax</dt>
          <dd>${order.totals.tax}</dd>
        </div>
        <div className="flex justify-between border-t border-line pt-2 font-bold">
          <dt>Total</dt>
          <dd>${order.totals.total}</dd>
        </div>
      </dl>

      {order.shippingAddress ? (
        <div className="mt-6 border-t border-line pt-5">
          <h2 className="m-0 text-[0.65rem] font-bold uppercase tracking-[0.18em] text-muted">
            Shipping to
          </h2>
          <address className="mt-3 flex flex-col gap-1 text-sm not-italic leading-relaxed text-ink">
            <span className="font-bold">{order.shippingAddress.fullName}</span>
            <span>{order.shippingAddress.street}</span>
            <span>
              {order.shippingAddress.city}, {order.shippingAddress.postalCode}
            </span>
            <span className="text-muted">{order.shippingAddress.phone}</span>
            {order.shippingAddress.notes ? (
              <span className="mt-1 text-xs text-muted">
                Note: {order.shippingAddress.notes}
              </span>
            ) : null}
          </address>
        </div>
      ) : null}

      <p className="mt-6 text-xs leading-relaxed text-muted">
        No payment was processed. Your order is saved as {order.status}.
      </p>

      <Link
        to="/"
        className="mt-6 inline-block bg-ink px-6 py-3 text-[0.7rem] font-bold uppercase tracking-[0.18em] text-cream no-underline transition-colors hover:bg-gold hover:text-night"
      >
        Continue shopping
      </Link>
    </div>
  );
}

function maskCardNumber(num: string): string {
  if (!num) {
    return "";
  }

  const visible = 4;
  const maskedLength = Math.max(0, num.length - visible * 2);
  const masked = "*".repeat(maskedLength);
  const first = num.slice(0, visible).replace(/(.{4})/g, "$1 ").trim();
  const mid = masked.replace(/(.{4})/g, "$1 ").trim();
  const last = num.slice(-visible).replace(/(.{4})/g, "$1 ").trim();

  return `${first} ${mid} ${last}`;
}

export default CheckoutPage;
