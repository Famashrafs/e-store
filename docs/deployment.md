# Deploying on Vercel

## What gets deployed

- The Vite build in `dist/` as the static site.
- One Node function, `api/index.js`, which wraps the Express app and answers everything under `/api/*`. It is built from `server/src/vercel.ts` by `scripts/build-api.mjs` during `npm run build`, and the built file is committed so Vercel always has it. Vercel runs `api/` unbundled as plain Node ESM, so the function must not contain relative imports of TypeScript source: bundling is what keeps it loading.
- `vercel.json` pins the settings: build command, output directory, and two rewrites. `/api/*` goes to the function, every other path falls back to `index.html` so client routes such as `/product/1` survive a refresh.

## Project settings

| Setting | Value |
| --- | --- |
| Framework preset | Vite (also set in `vercel.json`) |
| Build command | `npm run build` |
| Output directory | `dist` |
| Install command | `npm install` |
| Node.js version | 22.x (declared in `package.json` under `engines`) |

## Environment variables

Set these in Vercel under **Settings → Environment Variables**. They apply to the function, not to the static build.

| Variable | Required | Value |
| --- | --- | --- |
| `MONGODB_URI` | **Yes** | MongoDB connection string, for example an Atlas URI with a database name at the end |
| `CORS_ORIGINS` | No | Comma-separated origins, only if something other than the site itself calls the API |
| `VITE_GOOGLE_CLIENT_ID` | For Google sign-in | The Google OAuth client id. The `VITE_` name matters: the build inlines it into the page, and the server reads the same variable to verify the token. `GOOGLE_CLIENT_ID` also works on the server if you prefer the plain name |
| `APP_ORIGIN` | For password reset | The public site address used inside the reset link, for example `https://e-store-rust.vercel.app`. No trailing slash |
| `MAIL_TRANSPORT` | For password reset | `resend`, `console` or `none`. Unset means `resend` when `RESEND_API_KEY` exists, otherwise `console` |
| `RESEND_API_KEY` | For password reset | API key from resend.com. Keep it in Vercel only, never in the repository |
| `MAIL_FROM` | For password reset | Sender line, for example `E-Store <no-reply@yourdomain.com>`. With a fresh Resend account use `E-Store <onboarding@resend.dev>` until your domain is verified |

Do not set `VITE_API_URL` on Vercel. The frontend calls `/api` on its own origin, and the rewrite sends it to the function.

## Database

1. Create a MongoDB Atlas cluster and a database user.
2. In Atlas network access, allow `0.0.0.0/0`. Vercel functions do not have fixed IP addresses.
3. Copy the connection string and add the database name, for example `mongodb+srv://user:pass@cluster.mongodb.net/e-store`.
4. Load the catalog once from your machine:

```bash
MONGODB_URI="<your atlas uri>" npm run seed
```

Re-run that command whenever `server/src/data/products.ts` changes. Seeding is idempotent: products are upserted by id.

## Sessions and cookies

Sessions are stored in MongoDB and sent to the browser as an httpOnly, SameSite=Lax cookie. In production the cookie is also `Secure`, which requires HTTPS. Vercel serves the site over HTTPS, so nothing extra is needed. If the domain is ever served over plain HTTP, sign-in will silently fail because the browser will not store the cookie.

## Deploy

Push to `main`, or run `vercel --prod`. The function and the static site deploy together.

## After the first deploy

Check these in order:

- `https://<your-domain>/api/products` returns a JSON array. An empty array means the seed has not run yet.
- The home page tabs are filled with products.
- `https://<your-domain>/product/1` opens when typed directly and survives a refresh.
- `https://<your-domain>/api/products/9999` returns `404` with `{"error":"Product not found"}`.
- Sign up on `/login`, reload, and the header still shows your name. If it does not, the cookie is being dropped: check that the site is served over HTTPS and that `NODE_ENV` is `production` inside the function.
- Add a product to the cart, check out on `/checkout`, and the confirmation shows an order number. Then `https://<your-domain>/api/orders` returns that order while signed in. A `500` here means the function cannot reach MongoDB, the same cause as the catalog check above.

If `/api/products` returns `500` with `{"error":"Database unavailable"}`, `MONGODB_URI` is missing or Atlas is refusing the connection.

## What can only be confirmed after a real deploy

- That Vercel bundles the function and its imports from `server/` and `shared/` correctly, and that it cold-starts.
- That the rewrites behave as intended at Vercel's edge, including the order between the API rewrite and the SPA fallback.
- That Atlas accepts connections from Vercel's IP ranges.
- That the project actually runs the Node version declared in `engines`.

## Google sign-in

The site uses Google Identity Services on the page and verifies the returned ID token on the server. No client secret is involved, so nothing private is stored.

### What to create in Google Cloud

1. Open `https://console.cloud.google.com/apis/credentials` and pick (or create) a project.
2. If asked, configure the OAuth consent screen: user type **External**. Publishing status can stay in **Testing** while you try it. In Testing only the Google accounts listed as test users can sign in, so add your own address. Press **Publish app** when you want anyone to sign in.
3. **Create credentials -> OAuth client ID -> Web application.**
4. Under **Authorized JavaScript origins** add, one per line:
   - `http://localhost:5199` (local dev)
   - `https://e-store-rust.vercel.app` (production, no trailing slash)
   - your own domain later, if you add one
5. **Authorized redirect URIs** can stay empty: the button flow does not redirect.
6. Copy the client id (it ends in `.apps.googleusercontent.com`). It is public, so it goes in an env var, not a secret store.

### Where the id goes

- Local: `.env` at the repository root with `VITE_GOOGLE_CLIENT_ID=...`, then restart `npm run dev:all`.
- Vercel: add `VITE_GOOGLE_CLIENT_ID` and redeploy. The variable must exist **at build time** for the button to appear; changing it later needs a new deployment, not just a restart.

Without the variable the login page does not show a Google button, and `POST /api/auth/google` answers `503`. It never shows a button that cannot work.

### How the server checks the token

`server/src/lib/googleIdToken.ts` verifies the RS256 signature against `https://www.googleapis.com/oauth2/v3/certs` (keys cached for an hour, refetched once when the token names an unknown key id), then checks `iss`, `aud` against the client id, `exp` and `iat` with a 60 second clock skew, and that `email_verified` is true. Only then does it find the account by Google's `sub`, link it to an existing account with the same verified email, or create one.

## Email for password resets

Reset links are sent by email. The sender is pluggable so the store runs without a provider in development.

| Transport | What it does |
| --- | --- |
| `console` (default in dev) | Prints the message, including the link, to the server log. Refuses to print the link when `NODE_ENV=production` |
| `resend` | Calls the Resend HTTP API with `RESEND_API_KEY`. No extra dependency |
| `none` | Sends nothing and logs that it was skipped |

### Setting up Resend

1. Create an account at `https://resend.com` and an API key with sending permission.
2. Keep the key in Vercel, and in your local `.env` only if you want real email in dev. Never commit it; `.env` is gitignored.
3. Set `MAIL_TRANSPORT=resend`, `RESEND_API_KEY=...` and `MAIL_FROM=...`.
4. To send from your own domain, verify the domain in Resend and add its DNS records. Until then Resend only allows the shared `onboarding@resend.dev` sender, and only to your own account address.

Any other provider works by adding one function to `server/src/services/mailer.ts`; the rest of the flow does not change.

### How the reset flow protects itself

- The link carries a 32 byte random token. Only its SHA-256 hash is stored, so a database leak does not hand out working links.
- The token is consumed atomically on use, expires after 60 minutes, and every earlier token for that account is deleted when a new one is issued.
- `POST /api/auth/forgot-password` answers identically whether or not the address has an account, so it cannot be used to discover who is registered.
- Rate limits: 3 requests per email per hour, 10 per client address per hour, and 10 reset submissions per address per hour. They live in memory, so they apply per running instance; a multi-instance deployment needs a shared store for the same limits.
- A successful reset signs every other session out and clears the failed-login lock.
