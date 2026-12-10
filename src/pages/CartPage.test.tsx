import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import CartPage from "./CartPage";
import { CartProvider } from "../context/CartContext";
import { makeCartItem, makeProduct } from "../test/fixtures";
import type { CartItem } from "../types";

/** Live stock the fake validation endpoint answers with. */
let stockById: Record<number, number> = {};
let namesById: Record<number, string> = {};

function jsonResponse(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as unknown as Response;
}

function stubValidation() {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_url: string, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body ?? "{}")) as {
        items?: Array<{ productId: number; quantity: number }>;
      };
      const lines = (body.items ?? []).map((item) => {
        const available = stockById[item.productId] ?? 99;
        const status =
          available === 0
            ? "out-of-stock"
            : available < item.quantity
              ? "insufficient"
              : "ok";

        return {
          productId: item.productId,
          name: namesById[item.productId] ?? null,
          requested: item.quantity,
          available,
          status,
          ok: status === "ok",
        };
      });

      return jsonResponse({ ok: lines.every((line) => line.ok), lines });
    })
  );
}

function renderCartPage(items: CartItem[]) {
  window.localStorage.setItem("cart", JSON.stringify(items));

  return render(
    <MemoryRouter>
      <CartProvider>
        <CartPage />
      </CartProvider>
    </MemoryRouter>
  );
}

beforeEach(() => {
  stockById = {};
  namesById = {};
  stubValidation();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("CartPage money totals", () => {
  it("shows the empty state when the cart is empty", () => {
    renderCartPage([]);

    expect(screen.getByText("Nothing in the bag yet.")).toBeInTheDocument();
    expect(screen.queryByText(/^Total$/)).not.toBeInTheDocument();
  });

  it("applies the 20% discount and 10% tax to a single line", () => {
    renderCartPage([
      makeCartItem({ product: makeProduct({ id: 1, price: 200 }) }),
    ]);

    // 200 - 20% = 160, and 10% tax on 160 is 16, so the customer pays 176.
    expect(screen.getByText(/Subtotal · 1 item/)).toBeInTheDocument();
    expect(screen.getAllByText("$200").length).toBeGreaterThan(0);
    expect(screen.getByText("-$40")).toBeInTheDocument();
    expect(screen.getByText("$16")).toBeInTheDocument();
    expect(screen.getByText("$176")).toBeInTheDocument();
  });

  it("adds lines and quantities before discount and tax", () => {
    renderCartPage([
      makeCartItem({
        product: makeProduct({ id: 1, price: 75 }),
        quantity: 2,
      }),
      makeCartItem({ product: makeProduct({ id: 2, price: 50 }) }),
    ]);

    // 200 - 20% = 160, tax on 160 = 16, total 176.
    expect(screen.getByText(/Subtotal · 3 items/)).toBeInTheDocument();
    expect(screen.getByText("-$40")).toBeInTheDocument();
    expect(screen.getByText("$176")).toBeInTheDocument();
  });

  it("links to checkout once the cart has an item", () => {
    renderCartPage([makeCartItem({ product: makeProduct({ price: 10 }) })]);

    expect(screen.getByRole("link", { name: /Checkout/i })).toHaveAttribute(
      "href",
      "/checkout"
    );
  });
});

describe("CartPage stock check", () => {
  it("marks the line that is over stock and holds back checkout", async () => {
    stockById = { 23: 2 };
    namesById = { 23: "White Couch" };

    renderCartPage([
      makeCartItem({
        product: makeProduct({ id: 23, name: "White Couch", price: 500 }),
        quantity: 5,
      }),
    ]);

    expect(
      await screen.findByText("Only 2 left of White Couch")
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /Checkout/i })
    ).not.toBeInTheDocument();
    expect(
      screen
        .getAllByRole("alert")
        .some((alert) =>
          /Some items are no longer available/.test(alert.textContent ?? "")
        )
    ).toBe(true);
  });

  it("lets the line be reduced to what is left, then allows checkout", async () => {
    stockById = { 23: 2 };
    namesById = { 23: "White Couch" };

    renderCartPage([
      makeCartItem({
        product: makeProduct({ id: 23, name: "White Couch", price: 500 }),
        quantity: 5,
      }),
    ]);

    const reduce = await screen.findByRole("button", { name: "Reduce to 2" });
    reduce.click();

    expect(
      await screen.findByRole("link", { name: /Checkout/i })
    ).toHaveAttribute("href", "/checkout");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("leaves a cart alone when the check cannot run", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("offline");
      })
    );

    renderCartPage([makeCartItem({ product: makeProduct({ price: 10 }) })]);

    expect(
      await screen.findByRole("link", { name: /Checkout/i })
    ).toBeInTheDocument();
  });
});
