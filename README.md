# 🛒 E-Store

> A responsive e-commerce website built with **React**, **TypeScript**, **Tailwind CSS**, and **Vite**, featuring product browsing, authentication, cart management, and checkout pages.

## 📋 Overview

**E-Store** is a responsive e-commerce web application created to simulate a modern online shopping experience.

The project covers a complete frontend shopping flow, from the landing page and user authentication to viewing products, managing a shopping cart, and reaching the checkout stage.

---

## ✨ Features

* 🏠 **Landing Page**

  * Auto-playing hero carousel with 5 promotional slides
  * Product and promotional sections
  * Brand carousels
  * Categorized product tabs (Best Seller / New Arrival / Sale)
  * Scroll-reveal animations

* 🔐 **Authentication**

  * Login / Sign-up interface with animated SVG wave background
  * Toggle between login and sign-up
  * Password visibility toggle

* 🛍️ **Product Experience**

  * Product browsing
  * Product details with image gallery, color/size selectors, and quantity counter
  * Star-rating review form
  * Related products
  * Wishlist: save from any product card or the product page, with a live count in the header and a wishlist page to remove items or move them to the cart

* 🛒 **Shopping Cart**

  * Add products to cart (React Context + localStorage persistence)
  * Cart dropdown in the header with quantity controls
  * Cart page with item management and order summary (discount + taxes)
  * Checkout page with live credit card preview and flip animation, which creates a real order through the API and shows the order number (no payment is processed)
  * Sign up, sign in and sign out against the API, with an httpOnly cookie session

* 📱 **Responsive Design**

  * Mobile-friendly layout with hamburger menu
  * Responsive across different screen sizes

---

## 🛠️ Tech Stack

### Frontend

* **React 19** (functional components, hooks, Context API)
* **TypeScript 5.9** (strict domain types and typed React APIs)
* **Tailwind CSS 4** (utility-first styling)
* **Vite 8** (build tool & dev server)
* **React Router 7** (client-side routing)
* **Lucide React** (icons)

### Backend

* **Node.js + Express 5** (JSON API under `/api`)
* **TypeScript** (same strict config as the frontend)
* **MongoDB + Mongoose** (product catalog, seeded from `server/src/data/products.ts`)
* **Vitest** (unit, component and API tests)

### Tools

* Node.js
* npm
* Git
* GitHub
* VS Code

---

## 📁 Structure

```text
api/
└── index.js                 # Built by scripts/build-api.mjs; the deployed Vercel function

scripts/
└── build-api.mjs            # Bundles server/src/vercel.ts into api/index.js

server/
├── src/
│   ├── app.ts               # Express app: CORS, routes, 404 + error handling
│   ├── index.ts             # Local entry: connects to MongoDB, then listens
│   ├── db/connect.ts        # MongoDB connection built from MONGODB_URI
│   ├── models/productModel.ts       # Mongoose schema + product repository
│   ├── controllers/productController.ts
│   ├── routes/productRoutes.ts
│   ├── scripts/seed.ts      # Loads the catalog into MongoDB
│   └── data/products.ts     # Catalog seed data
└── .env.example

shared/
└── product.ts               # Product types shared by the API and the frontend

src/
├── main.tsx                 # React entry point
├── App.tsx                  # Route definitions
├── index.css                # Tailwind + custom theme & animations
├── api/client.ts            # fetch wrappers for /api/products
├── hooks/                   # useProducts / useProduct (loading + error state)
├── data/products.ts         # Category labels used by the product tabs
├── context/CartContext.tsx  # Cart state (localStorage persistence)
├── context/WishlistContext.tsx # Saved products (own localStorage key)
├── types/
│   ├── product.ts           # Product, category, and variant types
│   ├── cart.ts              # Cart state, actions, and context types
│   ├── user.ts              # User interface
│   ├── wishlist.ts          # Wishlist context types
│   ├── order.ts             # Order interface
│   └── index.ts             # Shared type exports
├── components/
│   ├── Layout.tsx           # Shared header/footer wrapper
│   ├── Header.tsx           # Top bar, nav, search, cart dropdown
│   ├── Footer.tsx           # Footer + scroll-to-top button
│   ├── CartMenu.tsx         # Header cart dropdown
│   ├── ProductCard.tsx      # Reusable product card
│   └── Reveal.tsx           # Scroll-reveal animation wrapper
└── pages/
    ├── HomePage.tsx         # Slider, ads, brands, tabs, blogs
    ├── ProductPage.tsx      # Product details + reviews
    ├── CartPage.tsx         # Cart items + order summary
    ├── CheckoutPage.tsx     # Creates the order through the API
    ├── ShopPage.tsx         # Search, category, filters and sorting (URL state)
    ├── WishlistPage.tsx     # Saved products: remove, or add to cart
    └── LoginPage.tsx        # Login / sign-up
```

---

## 🔌 API

| Method | Route | What it does |
| --- | --- | --- |
| GET | `/api/products` | Catalog, optionally filtered and sorted (see below) |
| GET | `/api/products/facets` | Brands, price range and catalog size for the filter controls |
| GET | `/api/products/:id` | One product, `404` when it does not exist |
| POST | `/api/auth/signup` | Create an account and start a session |
| POST | `/api/auth/login` | Sign in and start a session |
| POST | `/api/auth/logout` | End the session and clear the cookie |
| GET | `/api/auth/me` | The signed-in user, `401` without a session |
| GET | `/api/account` | Protected example route, `401` without a session |

Passwords are stored as bcrypt hashes. Sessions live in MongoDB and the browser only holds an httpOnly cookie, so no token is ever kept in localStorage. Five failed logins lock the account for 15 minutes.

---

## 🚀 Getting Started

### Prerequisites

* Node.js 22+
* A MongoDB database (local MongoDB, or a free MongoDB Atlas cluster)

### Environment variables

Copy the example file and fill it in:

```bash
cp server/.env.example server/.env
```

| Variable | Where | What it is |
| --- | --- | --- |
| `MONGODB_URI` | API | **Required.** MongoDB connection string, e.g. `mongodb://127.0.0.1:27017/e-store` or your Atlas URI |
| `PORT` | API | Port for the local API. Defaults to `4000` |
| `CORS_ORIGINS` | API | Comma-separated extra origins allowed in production. Not needed locally, and not needed on Vercel where the site and API share an origin |
| `VITE_API_URL` | Frontend | Optional. Only set it if the API lives on a different origin; by default the app calls `/api` on its own origin |

### Installation

Clone the repository:

```bash
git clone https://github.com/Famashrafs/e-store.git
```

Navigate into the project:

```bash
cd e-store
```

Install dependencies:

```bash
npm install
```

Start the API and the app together (the Vite dev server proxies `/api` to the API):

```bash
npm run dev:all
```

Load the catalog into MongoDB the first time, and any time the seed data changes:

```bash
npm run seed
```

Run the tests (unit, component and API):

```bash
npm test
```

Run strict TypeScript checks:

```bash
npm run typecheck
```

Build for production (TypeScript checks run first):

```bash
npm run build
```

Preview the production build:

```bash
npm run preview
```

---

## ☁️ Deployment

Deployed on Vercel as a static Vite build plus one serverless function that serves `/api/*` from the same Express app used locally. The settings, environment variables and post-deploy checks are in [docs/deployment.md](docs/deployment.md).

---

## 🌐 Live Demo

**E-Store:**
https://e-store-rust.vercel.app/

---

## 🎯 What I Learned

* React component architecture and hooks
* Strict TypeScript models for products, carts, users, and orders
* Context API for state management
* Client-side routing with React Router
* Utility-first styling with Tailwind CSS
* Building single-page applications with Vite
* Shopping cart workflows
* Form and checkout interfaces
* Responsive web development

---

## 🔮 Future Improvements

* 🔐 Full backend authentication
* 🗄️ Database integration
* 🛒 A more advanced persistent shopping cart
* 💳 Real payment integration
* 📦 Order tracking
* 👤 User dashboard
* 🔎 Advanced product filtering
* ❤️ Full wishlist page
* 🧑‍💼 Admin dashboard

---

## 👨‍💻 Author

**Fam Ashraf**

Frontend Developer focused on React, TypeScript, and modern web development.

* 🌐 Portfolio: https://portfolio-famashraf.vercel.app/
* 🐙 GitHub: https://github.com/Famashrafs

---

## ⭐ Support

If you find this project useful or interesting, consider giving the repository a ⭐.

> **Build. Learn. Improve.** 🚀