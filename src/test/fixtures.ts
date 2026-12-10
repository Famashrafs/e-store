import type { CartItem, Product } from "../types";

export function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: 1,
    category: "best",
    name: "Test Shoe",
    brand: "Test Brand",
    price: 200,
    compareAtPrice: null,
    image: "/img/cards/best-1.jpg",
    rating: 5,
    ratingCount: "(2,000)",
    stock: 10,
    description: "A test product used in the test suite.",
    images: ["/img/cards/best-1.jpg"],
    ...overrides,
  };
}

export function makeCartItem(overrides: Partial<CartItem> = {}): CartItem {
  const product = overrides.product ?? makeProduct();

  return {
    productId: product.id,
    product,
    quantity: 1,
    ...overrides,
  };
}
