# Audit: the store walked end to end as a customer

Written after going through the store the way a shopper would: land, browse,
search and filter, open a product, add to bag, change quantity, save to
wishlist, sign up, sign in, reset a password, check out, then sign in as an
admin and change stock and cancel an order.

## Fixed in this patch

| What | Where | Detail |
| --- | --- | --- |
| Card fields were not required | `src/lib/cardValidation.ts`, `src/pages/CheckoutPage.tsx` | The expiry month/year and CVV had no validation and the submit went through with them empty. Now the name, number, expiry and CVV are all required; the number must pass the Luhn check; the expiry must be this month or later; the CVV must be 3 or 4 digits. Errors appear under the fields and the order is not placed. Nothing is sent to the API: the order payload still carries only product ids and quantities. |
| Expiry years were hard-coded | same | The list was 20-26 and would have expired with the year. It is generated from the current year for the next 12 years. |
| Checkout was black on black | `src/pages/CheckoutPage.tsx` | The form sat on a navy gradient with black buttons and black text on it. Rebuilt on the light card surface with ink labels, a bordered input set, a black primary button and a red error state. The card preview keeps its dark face but its text is the on-dark token. |
| Contrast on fixed dark surfaces | tokens in `src/index.css` | Added `--color-on-night` and used it for the top bar, campaign banner, full-bleed hero slide, product badges, cart menu button and filter chips, so white text stays white in both themes. |
| No dark mode | `src/index.css`, `src/components/ThemeToggle.tsx`, `src/lib/theme.ts` | The palette block is overridden under `html.dark`, one toggle sits in the header, the choice is remembered, the system setting is followed until a side is picked, and an inline script in `index.html` sets it before first paint so there is no white flash. |
| No order history for customers | `src/pages/AccountPage.tsx` | The account page lists the five newest orders with date, item count, total and status. |
| Empty page sides | hero, shop, wishlist, account | Wider frames; the account page is a two-column layout. |

## Missing in the back end (worth building next)

1. **No payment.** `POST /api/orders` creates a `pending` order and reserves
   stock; nothing ever moves it to `paid`. A real integration (Stripe, Paymob)
   needs a payment intent, a webhook that marks the order paid, and a failure
   path that releases the stock.
2. **No shipping address or delivery details on the order.** The order model
   holds items, totals and status only, so nothing can be shipped. Needs an
   address block (name, phone, street, city, postal code) with validation, plus
   a per-customer address book if you want saved addresses.
3. **No email.** Apart from the password reset link, nothing is sent: no order
   confirmation, no shipping notice, no welcome mail. Needs a transactional
   provider and templates.
4. **Product creation is missing.** Admin can change stock and cancel orders,
   not add or edit a product (name, brand, category, price, description,
   images). This is the biggest gap for actually running the shop.
5. **Wishlist is browser-only.** It lives in localStorage, so it does not follow
   a customer between devices and is lost when the browser data is cleared.
   A `wishlist` collection keyed by user would fix it.
6. **No reviews or ratings of their own.** `rating` and `reviewCount` are
   static product fields, so the star row is decoration.
7. **No coupons.** `discount` is always 0 in the totals calculation; the field
   exists but nothing sets it.
8. **Order status has no history.** Only the latest status is stored, and there
   is no admin "mark as shipped / delivered" step.
9. **No rate limit on order creation** (login and password reset do have one),
   so a script could reserve stock repeatedly.
10. **No image upload.** Product photos are URLs; the profile picture is a data
    URL on the user record. Fine at this size, but a bucket is the next step
    when products get added from the dashboard.

## Missing in the database

- Orders store a shipping address (name, phone, street, city, postal code, a
  free delivery note) as a snapshot, not as a reference to a saved address:
  editing an account later must not rewrite where an old order went. They still
  have no payment reference, no status history, and no `updatedAt` surfaced to
  the client.
- Products have no `createdAt` sorting beyond `newArrival` flags, no soft
  delete, and no stock movement log (so "why did stock drop" is unanswerable).
- Users have no phone, no default address, no marketing opt-in, no last-seen.
- No index on `orders.userId` (the list query is per user) beyond the default.

## Missing in the front end

- **404 page** is in place, in both themes, with the path that was tried and
  links back to the shop and home.
- **No customer order detail page.** History lists orders; opening one is next.
- **Search has no suggestions** and no "no results" help beyond the message.
- **No loading skeletons**; pages show a text line while data arrives.
- **Cart is not merged across devices** (it is localStorage like the wishlist).
- **Admin page has no pagination**; every product and order loads at once.

## Recommended, in this order

1. ~~Product create/edit in the dashboard~~ (done).
2. ~~Shipping address at checkout~~ (done); the order confirmation email is not.
3. Payment provider with a webhook: the proposed design, the provider options
   for an Egypt-registered business, and the parts only you can set up are in
   `docs/payments.md`.
4. Customer order detail page and a 404 page (small, visible polish).
5. Wishlist and cart on the server.

## Not important for now

- Reviews, coupons, loyalty points, multi-currency, i18n: real features but
  none of them block selling.
- Product image upload: URLs work while the catalogue is small.
- Fancy animations, a second font family, extra hero slides: the store already
  has more motion than it needs.
