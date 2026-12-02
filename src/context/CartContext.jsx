import { createContext, useContext, useEffect, useReducer } from "react";

const CartContext = createContext(null);

const CART_KEY = "cart";

function loadCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY)) || [];
  } catch {
    return [];
  }
}

function cartReducer(cart, action) {
  switch (action.type) {
    case "ADD": {
      const existing = cart.find(
        (i) => i.productId === action.product.id
      );
      if (existing) {
        return cart.map((item) =>
          item.productId === action.product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...cart, { productId: action.product.id, product: action.product, quantity: 1 }];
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

export function CartProvider({ children }) {
  const [cart, dispatch] = useReducer(cartReducer, undefined, loadCart);

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart]);

  const addToCart = (product) => dispatch({ type: "ADD", product });
  const removeFromCart = (productId) =>
    dispatch({ type: "REMOVE", productId });
  const increment = (productId) => dispatch({ type: "INCREMENT", productId });
  const decrement = (productId) => dispatch({ type: "DECREMENT", productId });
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

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}