import { describe, expect, it } from "vitest";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { CartProvider, useCart } from "./CartContext";
import { makeProduct } from "../test/fixtures";

function wrapper({ children }: { children: ReactNode }) {
  return <CartProvider>{children}</CartProvider>;
}

function renderCart() {
  return renderHook(() => useCart(), { wrapper });
}

describe("cart reducer", () => {
  it("starts empty", () => {
    const { result } = renderCart();

    expect(result.current.cart).toEqual([]);
    expect(result.current.totalPrice).toBe(0);
    expect(result.current.totalProducts).toBe(0);
  });

  it("adds a new product as one line with quantity 1", () => {
    const { result } = renderCart();
    const product = makeProduct();

    act(() => {
      result.current.addToCart(product);
    });

    expect(result.current.cart).toHaveLength(1);
    expect(result.current.cart[0]?.productId).toBe(product.id);
    expect(result.current.cart[0]?.quantity).toBe(1);
  });

  it("increments quantity instead of duplicating the line", () => {
    const { result } = renderCart();
    const product = makeProduct();

    act(() => {
      result.current.addToCart(product);
    });
    act(() => {
      result.current.addToCart(product);
    });

    expect(result.current.cart).toHaveLength(1);
    expect(result.current.cart[0]?.quantity).toBe(2);
  });

  it("removes only the requested product", () => {
    const { result } = renderCart();
    const first = makeProduct({ id: 1, name: "First" });
    const second = makeProduct({ id: 2, name: "Second" });

    act(() => {
      result.current.addToCart(first);
    });
    act(() => {
      result.current.addToCart(second);
    });
    act(() => {
      result.current.removeFromCart(first.id);
    });

    expect(result.current.cart).toHaveLength(1);
    expect(result.current.cart[0]?.productId).toBe(second.id);
  });

  it("keeps quantity at 1 when decrementing the last unit", () => {
    const { result } = renderCart();
    const product = makeProduct();

    act(() => {
      result.current.addToCart(product);
    });
    act(() => {
      result.current.decrement(product.id);
    });

    expect(result.current.cart[0]?.quantity).toBe(1);
  });

  it("decrements above 1 and increments again", () => {
    const { result } = renderCart();
    const product = makeProduct();

    act(() => {
      result.current.addToCart(product);
    });
    act(() => {
      result.current.increment(product.id);
    });
    act(() => {
      result.current.increment(product.id);
    });
    expect(result.current.cart[0]?.quantity).toBe(3);

    act(() => {
      result.current.decrement(product.id);
    });
    expect(result.current.cart[0]?.quantity).toBe(2);
  });

  it("ignores actions aimed at a product that is not in the cart", () => {
    const { result } = renderCart();
    const product = makeProduct();

    act(() => {
      result.current.addToCart(product);
    });
    act(() => {
      result.current.increment(999);
    });
    act(() => {
      result.current.decrement(999);
    });
    act(() => {
      result.current.removeFromCart(999);
    });

    expect(result.current.cart).toHaveLength(1);
    expect(result.current.cart[0]?.quantity).toBe(1);
  });

  it("clears the cart", () => {
    const { result } = renderCart();

    act(() => {
      result.current.addToCart(makeProduct({ id: 1 }));
    });
    act(() => {
      result.current.addToCart(makeProduct({ id: 2 }));
    });
    act(() => {
      result.current.clearCart();
    });

    expect(result.current.cart).toEqual([]);
  });

  it("totals price and product count across lines and quantities", () => {
    const { result } = renderCart();

    act(() => {
      result.current.addToCart(makeProduct({ id: 1, price: 200 }));
    });
    act(() => {
      result.current.addToCart(makeProduct({ id: 1, price: 200 }));
    });
    act(() => {
      result.current.addToCart(makeProduct({ id: 2, price: 50 }));
    });

    expect(result.current.totalProducts).toBe(3);
    expect(result.current.totalPrice).toBe(450);
  });

  it("writes the cart to localStorage", () => {
    const { result } = renderCart();
    const product = makeProduct({ id: 7, price: 20 });

    act(() => {
      result.current.addToCart(product);
    });

    const stored = window.localStorage.getItem("cart");
    expect(stored).not.toBeNull();
    const parsed: unknown = JSON.parse(stored ?? "[]");

    expect(parsed).toEqual([
      { productId: 7, product, quantity: 1 },
    ]);
  });
});
