import {
  createContext,
  useContext,
  useEffect,
  useReducer,
  type ReactNode,
} from "react";
import type {
  CartAction,
  CartContextValue,
  CartItem,
  CartState,
  CategoryId,
  Product,
} from "../types";

const CartContext = createContext<CartContextValue | undefined>(undefined);

const CART_KEY = "cart";

function isCategoryId(value: unknown): value is CategoryId {
  return value === "best" || value === "new" || value === "sale";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isProduct(value: unknown): value is Product {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.id === "number" &&
    Number.isInteger(value.id) &&
    isCategoryId(value.category) &&
    typeof value.name === "string" &&
    typeof value.price === "number" &&
    Number.isFinite(value.price) &&
    typeof value.image === "string" &&
    typeof value.rating === "number" &&
    typeof value.ratingCount === "string"
  );
}

function isCartItem(value: unknown): value is CartItem {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.productId === "number" &&
    Number.isInteger(value.productId) &&
    typeof value.quantity === "number" &&
    Number.isInteger(value.quantity) &&
    value.quantity > 0 &&
    isProduct(value.product) &&
    value.product.id === value.productId
  );
}

function loadCart(): CartState {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const storedCart = window.localStorage.getItem(CART_KEY);

    if (!storedCart) {
      return [];
    }

    const parsedCart: unknown = JSON.parse(storedCart);

    if (!Array.isArray(parsedCart)) {
      return [];
    }

    const items: unknown[] = parsedCart;
    return items.filter(isCartItem);
  } catch {
    return [];
  }
}

function cartReducer(cart: CartState, action: CartAction): CartState {
  switch (action.type) {
    case "ADD": {
      // Never more than the catalog says is available.
      const available = action.product.stock;

      if (available <= 0) {
        return cart;
      }

      const requested = Math.max(1, action.quantity);
      const existing = cart.find(
        (item) => item.productId === action.product.id
      );

      if (existing) {
        return cart.map((item) =>
          item.productId === action.product.id
            ? {
                ...item,
                quantity: Math.min(item.quantity + requested, available),
              }
            : item
        );
      }

      return [
        ...cart,
        {
          productId: action.product.id,
          product: action.product,
          quantity: Math.min(requested, available),
        },
      ];
    }
    case "SET_QUANTITY": {
      const available = cart.find(
        (item) => item.productId === action.productId
      )?.product.stock;

      return cart.map((item) =>
        item.productId === action.productId
          ? {
              ...item,
              quantity: Math.min(
                Math.max(1, Math.round(action.quantity)),
                Math.max(1, available ?? action.quantity)
              ),
            }
          : item
      );
    }
    case "REMOVE":
      return cart.filter((item) => item.productId !== action.productId);
    case "INCREMENT":
      return cart.map((item) =>
        item.productId === action.productId
          ? { ...item, quantity: item.quantity + 1 }
          : item
      );
    case "DECREMENT":
      return cart.map((item) =>
        item.productId === action.productId
          ? { ...item, quantity: Math.max(1, item.quantity - 1) }
          : item
      );
    case "CLEAR":
      return [];
    default:
      return cart;
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, dispatch] = useReducer(cartReducer, undefined, loadCart);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // Storage can be unavailable in privacy-restricted browser contexts.
    }
  }, [cart]);

  const addToCart = (product: Product, quantity = 1) =>
    dispatch({ type: "ADD", product, quantity });
  const removeFromCart = (productId: number) =>
    dispatch({ type: "REMOVE", productId });
  const setQuantity = (productId: number, quantity: number) =>
    dispatch({ type: "SET_QUANTITY", productId, quantity });
  const increment = (productId: number) =>
    dispatch({ type: "INCREMENT", productId });
  const decrement = (productId: number) =>
    dispatch({ type: "DECREMENT", productId });
  const clearCart = () => dispatch({ type: "CLEAR" });

  const totalPrice = cart.reduce(
    (sum, item) => sum + item.quantity * item.product.price,
    0
  );
  const totalProducts = cart.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        setQuantity,
        increment,
        decrement,
        clearCart,
        totalPrice,
        totalProducts,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);

  if (context === undefined) {
    throw new Error("useCart must be used within CartProvider");
  }

  return context;
}
