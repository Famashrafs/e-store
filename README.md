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
  * Wishlist toggle

* 🛒 **Shopping Cart**

  * Add products to cart (React Context + localStorage persistence)
  * Cart dropdown in the header with quantity controls
  * Cart page with item management and order summary (discount + taxes)
  * Checkout page with live credit card preview and flip animation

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

### Tools

* Node.js
* npm
* Git
* GitHub
* VS Code

---

## 📁 Structure

```text
src/
├── main.tsx                 # React entry point
├── App.tsx                  # Route definitions
├── index.css                # Tailwind + custom theme & animations
├── data/products.ts         # Typed product catalog
├── context/CartContext.tsx  # Cart state (localStorage persistence)
├── types/
│   ├── product.ts           # Product, category, and variant types
│   ├── cart.ts              # Cart state, actions, and context types
│   ├── user.ts              # User interface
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
    ├── CheckoutPage.tsx     # Payment form + card preview
    └── LoginPage.tsx        # Login / sign-up
```

---

## 🚀 Getting Started

### Prerequisites

* Node.js 18+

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

Start the development server:

```bash
npm run dev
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