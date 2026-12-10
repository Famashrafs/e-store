import { describe, expect, it } from "vitest";
import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { CartProvider, useCart } from "./CartContext";
import { makeCartItem } from "../test/fixtures";

function wrapper({ children }: { children: ReactNode }) {
  return <CartProvider>{children}</CartProvider>;
}

function renderWithStoredCart(value: string) {
  window.localStorage.setItem("cart", value);

  return renderHook(() => useCart(), { wrapper });
}

describe("safe cart parsing from localStorage", () => {
  it("restores a valid stored cart", () => {
    const item = makeCartItem({ quantity: 3 });

    const { result } = renderWithStoredCart(JSON.stringify([item]));

    expect(result.current.cart).toHaveLength(1);
    expect(result.current.cart[0]?.productId).toBe(item.productId);
    expect(result.current.cart[0]?.quantity).toBe(3);
    expect(result.current.totalPrice).toBe(item.product.price * 3);
  });

  it("ignores invalid JSON instead of throwing", () => {
    const { result } = renderWithStoredCart("{not json at all");

    expect(result.current.cart).toEqual([]);
    expect(result.current.totalPrice).toBe(0);
  });

  it("ignores a stored value that is not an array", () => {
    const { result } = renderWithStoredCart(JSON.stringify({ productId: 1 }));

    expect(result.current.cart).toEqual([]);
  });

  it("ignores a stored JSON string", () => {
    const { result } = renderWithStoredCart(JSON.stringify("cart"));

    expect(result.current.cart).toEqual([]);
  });

  it("drops malformed entries and keeps the valid ones", () => {
    const valid = makeCartItem({ productId: 1, quantity: 2 });
    const malformed = [
      null,
      42,
      "item",
      [],
      {},
      { productId: 1 },
      { productId: 1, product: valid.product },
    ];

    const { result } = renderWithStoredCart(
      JSON.stringify([malformed[0], valid, malformed[6]])
    );

    expect(result.current.cart).toHaveLength(1);
    expect(result.current.cart[0]?.productId).toBe(1);
  });

  it("drops entries with a quantity below 1", () => {
    const zero = makeCartItem({ productId: 1, quantity: 0 });
    const negative = makeCartItem({ productId: 2, quantity: -3 });

    const { result } = renderWithStoredCart(JSON.stringify([zero, negative]));

    expect(result.current.cart).toEqual([]);
  });

  it("drops entries with a non-integer quantity", () => {
    const fractional = makeCartItem({ productId: 1, quantity: 1.5 });

    const { result } = renderWithStoredCart(JSON.stringify([fractional]));

    expect(result.current.cart).toEqual([]);
  });

  it("drops entries whose product id does not match the line", () => {
    const mismatched = {
      ...makeCartItem({ productId: 5 }),
      product: makeCartItem({ productId: 9 }).product,
    };

    const { result } = renderWithStoredCart(JSON.stringify([mismatched]));

    expect(result.current.cart).toEqual([]);
  });

  it("drops entries with an unknown category or a non-numeric price", () => {
    const badCategory = makeCartItem({ productId: 1 });
    badCategory.product = { ...badCategory.product, category: "shoes" as never };
    const badPrice = makeCartItem({ productId: 2 });
    badPrice.product = { ...badPrice.product, price: "200" as never };

    const { result } = renderWithStoredCart(
      JSON.stringify([badCategory, badPrice])
    );

    expect(result.current.cart).toEqual([]);
  });

  it("rewrites storage with only the entries it kept", () => {
    const valid = makeCartItem({ productId: 1 });
    const invalid = { productId: 2 };

    renderWithStoredCart(JSON.stringify([valid, invalid]));

    const stored = window.localStorage.getItem("cart");
    const parsed: unknown = JSON.parse(stored ?? "[]");

    expect(Array.isArray(parsed)).toBe(true);
    expect(parsed).toHaveLength(1);
  });

  it("starts empty when nothing is stored", () => {
    const { result } = renderHook(() => useCart(), { wrapper });

    expect(result.current.cart).toEqual([]);
  });
});
