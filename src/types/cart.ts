import type { Product } from "./product";

export interface CartItem {
  productId: number;
  product: Product;
  quantity: number;
}

export type CartState = CartItem[];

export type CartAction =
  | { type: "ADD"; product: Product; quantity: number }
  | { type: "SET_QUANTITY"; productId: number; quantity: number }
  | { type: "REMOVE"; productId: number }
  | { type: "INCREMENT"; productId: number }
  | { type: "DECREMENT"; productId: number }
  | { type: "CLEAR" };

export interface CartContextValue {
  cart: CartState;
  addToCart: (product: Product, quantity?: number) => void;
  setQuantity: (productId: number, quantity: number) => void;
  removeFromCart: (productId: number) => void;
  increment: (productId: number) => void;
  decrement: (productId: number) => void;
  clearCart: () => void;
  totalPrice: number;
  totalProducts: number;
}
