# 🛒 E-Store

> A responsive e-commerce website built with **React**, **Tailwind CSS**, and **Vite**, featuring product browsing, authentication, cart management, and checkout pages.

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
├── main.jsx                 # React entry point
├── App.jsx                  # Route definitions
├── index.css                # Tailwind + custom theme & animations
├── data/products.js         # Product catalog
├── context/CartContext.jsx  # Cart state (localStorage persistence)
├── components/
│   ├── Layout.jsx           # Shared header/footer wrapper
│   ├── Header.jsx           # Top bar, nav, search, cart dropdown
│   ├── Footer.jsx           # Footer + scroll-to-top button
│   ├── CartMenu.jsx         # Header cart dropdown
│   ├── ProductCard.jsx      # Reusable product card
│   └── Reveal.jsx           # Scroll-reveal animation wrapper
└── pages/
    ├── HomePage.jsx         # Slider, ads, brands, tabs, blogs
    ├── ProductPage.jsx      # Product details + reviews
    ├── CartPage.jsx         # Cart items + order summary
    ├── CheckoutPage.jsx     # Payment form + card preview
    └── LoginPage.jsx        # Login / sign-up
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

Build for production:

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

Frontend Developer focused on React, JavaScript, and modern web development.

* 🌐 Portfolio: https://portfolio-famashraf.vercel.app/
* 🐙 GitHub: https://github.com/Famashrafs

---

## ⭐ Support

If you find this project useful or interesting, consider giving the repository a ⭐.

> **Build. Learn. Improve.** 🚀