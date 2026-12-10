# Payment design proposal

Nothing in this document is wired up. The store takes no money today, holds no
provider keys, and the order is saved as `pending`. This is the design I would
build, the parts that are yours to set up, and the order I would do them in.

Checked against live sources on 10 December 2026. Provider rules and fees
change; re-check each provider's own site before you sign anything.

## Where the store is today

- `POST /api/orders` prices every line from the catalog itself, reserves stock,
  and saves the order with `status: "pending"`. No payment is attempted.
- Checkout collects a card number, expiry and CVV in the store's own form, and
  `src/lib/cardValidation.ts` checks them. **None of it leaves the browser**: the
  request body is product ids, quantities and the shipping address.
- The confirmation page says plainly that no payment was processed.

That card form is a demo. A real store must not take card numbers in its own
form: it would put the store in PCI scope, and the provider's hosted page does
the same job with the provider carrying that responsibility. So the first code
change below removes the card fields, not extends them.

## The flow I would build

1. Customer presses **Place order**. The server creates the order as
   `awaiting_payment` and reserves stock, exactly as it does now.
2. The server asks the provider for a payment session and gets back a URL or a
   client token.
3. The browser is redirected to the provider's hosted page. Card data is typed
   there, on the provider's domain. The store never sees it.
4. The provider calls a webhook on our server. That callback, not the browser,
   is what marks the order `paid`. The browser redirect back is only used to
   show a result message.
5. If the payment fails, or the session expires, the order goes `failed` and the
   reserved stock is released.

The one rule that matters: **the browser never decides that an order is paid.**
Anyone can visit a success URL. Only a webhook with a verified signature counts.

## Which provider

Two hard facts shape the choice:

- **Stripe is not available to a business registered in Egypt.** Stripe's own
  country list does not include Egypt (https://stripe.com/global, fetched
  10 Dec 2026). If the business were registered elsewhere that changes, but not
  for an Egyptian registration.
- Egyptian providers are licensed by the Central Bank of Egypt, and the ones
  aimed at online stores support cards, Meeza, wallets (Vodafone Cash and
  similar), InstaPay and instalments. Which methods you get decides conversion
  more than the brand does.

Providers that state they cover Egyptian online stores: **Paymob**, **Kashier**,
**Geidea**, **Tap Payments**, **PayTabs**, **XPay**, **Fawry**, **PaySky**
(source: Kashier's comparison of Egyptian gateways, 23 Nov 2026,
https://www.kashier.io/blog/best-payment-gateways-egypt, which is a vendor's own
guide, so read it as a starting list and confirm each one on its own site).

**My pick: Paymob**, because its documented flow fits this codebase with the
least work, and it publishes a test environment:

- Create Intention API: your server posts the amount, currency, items and the
  order id; the response carries the provider order id and a client secret
  (https://developers.paymob.com/paymob-docs/developers/intention-apis/create-intention).
- Unified Checkout redirection: send the browser to
  `https://eg.checkout.paymob.com/?publicKey=...&clientSecret=...` and the
  customer pays on Paymob's page
  (https://developers.paymob.com/paymob-docs/developers/checkout-experiences/unified-checkout-redirection).
- Transaction callbacks, with HMAC on the payload, for both the server-to-server
  event and the customer redirect
  (https://developers.paymob.com/paymob-docs/developers/webhook-callbacks-and-hmac).
- Test credentials exist, so the whole flow can be built and demoed before any
  real money is involved.

Tap Payments has the same shape (redirect plus webhook,
https://developers.tap.company/docs/redirect). If you prefer it, only the
provider adapter changes.

## What you have to set up yourself

I cannot do any of these, and none of them should be done before you decide you
want live payments:

1. **Pick the provider and open a merchant account.** Expect KYC: for a company,
   a commercial register and tax card; for an individual, a national ID and a
   live website. Each provider states its own requirements. Ask for the Central
   Bank of Egypt licence and the PCI DSS certificate.
2. **Get the keys.** Dashboard, then Developers: a secret key, a public key, and
   an integration id. Test keys first, live keys only when you go live.
3. **Decide the currency.** The catalog is priced in USD. An Egyptian merchant
   account settles in EGP, and the provider charges fees on the settled amount.
   Either reprice the catalog in EGP, or accept the provider's conversion and
   show the customer the converted total before they pay. This is a product
   decision, not a code one.
4. **A domain with HTTPS.** The webhook must be reachable at a stable public
   URL, e.g. `https://your-domain/api/payments/webhook`. Vercel works; the
   current `api/index.js` function already deploys the Express app there.
5. **Register the webhook URL and the return URL** in the provider dashboard.
6. **Write the boring pages**: terms of sale, refund and cancellation policy,
   delivery times and costs, and a support contact. Providers ask for these
   during review, and customers look for them.
7. **Go-live review** with the provider, then swap test keys for live ones.

Until step 2 is done, the store keeps working exactly as it does now: order
saved as `pending`, no payment attempted.

## What I would change in the repo

Roughly a day of work once keys exist, in this order:

1. **Order model** (`shared/order.ts`, `server/src/models/orderModel.ts`):
   add `payment: { provider, providerOrderId, status, paidAt, amount, currency }`,
   defaulting to `null`; add `awaiting_payment` and `failed` to the status enum.
2. **A provider adapter** (`server/src/services/paymentService.ts`): one
   interface, `createSession(order)` and `verifyWebhook(rawBody, signature)`,
   with the provider's HTTP calls behind it. Nothing else in the app talks to
   the provider.
3. **Routes** (`server/src/routes/paymentRoutes.ts`):
   - `POST /api/orders` returns `{ order, paymentUrl }` when a provider is
     configured, and `{ order }` when it is not.
   - `POST /api/payments/webhook`: verify the HMAC over the raw body, look the
     order up by the provider order id, and only then move it to `paid`. Repeated
     deliveries must be safe: the provider order id is unique in the database and
     a second callback for a paid order is a no-op.
4. **Stock release** (`server/src/services/orderService.ts`): a payment that
   fails or a session that expires puts the reserved units back. Today stock is
   reserved at order creation, which is right for a redirect flow, but a
   customer who abandons the provider page would hold it forever without this.
   Add a 30 minute expiry sweep.
5. **Checkout page** (`src/pages/CheckoutPage.tsx`): drop the card fields and
   the card preview, keep the address step, and turn the button into
   "Pay now" which redirects to `paymentUrl`. Keep the current no-provider
   behaviour behind a flag so the demo still works.
6. **Config** (`.env.example`): `PAYMENT_PROVIDER`, `PAYMENT_SECRET_KEY`,
   `PAYMENT_PUBLIC_KEY`, `PAYMENT_INTEGRATION_ID`, `PAYMENT_HMAC_SECRET`,
   `PAYMENT_CURRENCY`, and `PAYMENT_MODE=test|live`. Missing keys mean payments
   are off, and the API says so instead of failing halfway.
7. **Tests**: a fake provider in the test suite, plus webhook tests for a valid
   signature, a wrong signature, a replayed callback, and a callback for an
   order that does not exist.

Refunds in v1: do them in the provider dashboard and mark the order `cancelled`
in the admin page. A refund API is a later step.

## Rules I would keep in the code

- No card number, expiry or CVV ever reaches this server, a log, or the
  database. The card form goes away with the integration.
- The webhook verifies the signature over the raw request body before it parses
  or trusts anything, and it is the only path that sets `paid`.
- Amounts are recomputed on the server from the catalog, and the amount sent to
  the provider comes from that number, never from the browser.
- Provider ids are unique in the database, so a repeated callback cannot create
  a second payment or a second stock deduction.
- Live keys never go in the repo. `.env` is already ignored.

## What I would do next, concretely

1. You decide: provider, currency, and whether this is a demo-only sandbox or a
   store that will take real orders.
2. I build the adapter and the webhook against test credentials, with a fake
   provider in the tests, and show you a full order going through the test
   checkout.
3. You do the merchant account, the domain, the webhook registration and the
   policy pages.
4. We do a live test order for a small amount, then you switch the keys.

Steps 1 and 2 need nothing from a bank. Steps 3 and 4 are yours.
