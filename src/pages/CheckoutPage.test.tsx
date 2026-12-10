import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import CheckoutPage from "./CheckoutPage";
import { AuthProvider } from "../context/AuthContext";
import { CartProvider } from "../context/CartContext";
import { makeCartItem, makeProduct } from "../test/fixtures";
import type { CartItem, Order } from "../types";

const ORDER: Order = {
  id: "66f1c0ffee1234567890abcd",
  items: [
    {
      productId: 1,
      name: "Test Shoe",
      image: "/img/cards/best-1.jpg",
      unitPrice: 200,
      quantity: 2,
      lineTotal: 400,
    },
  ],
  totals: { subtotal: 400, discount: 80, tax: 40, total: 360 },
  status: "pending",
  shippingAddress: {
    fullName: "Fam Ashraf",
    phone: "+20 100 145 9720",
    street: "24 Sharia El-Geish",
    city: "Assiut",
    postalCode: "71515",
    notes: "",
  },
  createdAt: "2026-12-09T00:10:00.000Z",
};

const SIGNED_IN = {
  id: "64b7f1c2f1a2b3c4d5e6f7a8",
  email: "fam@example.com",
  name: "Fam Ashraf",
  role: "customer" as const,
  avatarUrl: null,
};

function renderCheckout(items: CartItem[]) {
  window.localStorage.setItem("cart", JSON.stringify(items));

  return render(
    <MemoryRouter>
      <AuthProvider>
        <CartProvider>
          <CheckoutPage />
        </CartProvider>
      </AuthProvider>
    </MemoryRouter>
  );
}

function jsonResponse(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as unknown as Response;
}

/** The fake stock check: every line fits unless `available` says otherwise. */
function validationFrom(init: RequestInit | undefined, available = 99) {
  const body = JSON.parse(String(init?.body ?? "{}")) as {
    items?: Array<{ productId: number; quantity: number }>;
  };
  const lines = (body.items ?? []).map((item) => {
    const status =
      available === 0
        ? "out-of-stock"
        : available < item.quantity
          ? "insufficient"
          : "ok";

    return {
      productId: item.productId,
      name: "White Couch",
      requested: item.quantity,
      available,
      status,
      ok: status === "ok",
    };
  });

  return jsonResponse({ ok: lines.every((line) => line.ok), lines });
}

/**
 * One fetch stub for the whole page: the session, the stock check, and the
 * order. Each test overrides only the answer it cares about.
 */
function stubFetch(
  handlers: {
    validate?: (init?: RequestInit) => Response;
    order?: (init?: RequestInit) => Response;
  } = {}
) {
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    if (url === "/api/auth/me") {
      return jsonResponse({ user: SIGNED_IN });
    }

    if (url === "/api/cart/validate") {
      return handlers.validate ? handlers.validate(init) : validationFrom(init);
    }

    if (url === "/api/orders") {
      return handlers.order
        ? handlers.order(init)
        : jsonResponse({ order: ORDER }, 201);
    }

    return jsonResponse({ error: "Not found" }, 404);
  });

  vi.stubGlobal("fetch", fetchMock);

  return fetchMock;
}

function orderCalls(fetchMock: ReturnType<typeof stubFetch>) {
  return fetchMock.mock.calls.filter(([called]) => called === "/api/orders");
}

/** The delivery fields, filled the way a customer would. */
async function fillAddress(user: ReturnType<typeof userEvent.setup>) {
  const name = await screen.findByPlaceholderText(
    "Name of the person receiving it"
  );

  await waitFor(() => expect(name).toHaveValue("Fam Ashraf"));
  await user.type(
    screen.getByPlaceholderText("e.g. 0100 000 0000"),
    "+20 100 145 9720"
  );
  await user.type(
    screen.getByPlaceholderText("Street, building, flat"),
    "24 Sharia El-Geish"
  );
  await user.type(screen.getByPlaceholderText("City"), "Assiut");
  await user.type(screen.getByPlaceholderText("Postal code"), "71515");
}

async function fillCard(user: ReturnType<typeof userEvent.setup>) {
  // The stock check runs before the form, so wait for it to appear.
  await user.type(await screen.findByPlaceholderText("Fam Ashraf"), "Fam Ashraf");
  await user.type(
    screen.getByPlaceholderText("4242 4242 4242 4242"),
    "4242424242424242"
  );
  await user.selectOptions(screen.getByLabelText("Month"), "09");
  await user.selectOptions(screen.getByLabelText("Year"), "28");
  await user.type(screen.getByPlaceholderText("123"), "123");
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("CheckoutPage", () => {
  it("creates the order through the API and shows the order number", async () => {
    const user = userEvent.setup();
    const fetchMock = stubFetch();

    renderCheckout([
      makeCartItem({ product: makeProduct({ id: 1, price: 200 }), quantity: 2 }),
    ]);

    await fillAddress(user);
    await fillCard(user);
    await user.click(screen.getByRole("button", { name: /place order/i }));

    expect(await screen.findByText("Order placed")).toBeInTheDocument();
    // The receipt shows the short order number, not the database id.
    expect(
      screen.getByText(`#${ORDER.id.slice(-6).toUpperCase()}`)
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "No payment was processed. Your order is saved as pending."
      )
    ).toBeInTheDocument();
    expect(screen.getByText("$360")).toBeInTheDocument();

    // The address travels with the order and is shown back on the receipt.
    expect(screen.getByText("24 Sharia El-Geish")).toBeInTheDocument();
    expect(screen.getByText(/Assiut, 71515/)).toBeInTheDocument();

    const calls = orderCalls(fetchMock) as unknown as Array<
      [string, RequestInit]
    >;
    expect(calls).toHaveLength(1);
    expect(calls[0]?.[0]).toBe("/api/orders");
    expect(calls[0]?.[1].method).toBe("POST");
    expect(JSON.parse(String(calls[0]?.[1].body))).toEqual({
      items: [{ productId: 1, quantity: 2 }],
      shippingAddress: {
        fullName: "Fam Ashraf",
        phone: "+20 100 145 9720",
        street: "24 Sharia El-Geish",
        city: "Assiut",
        postalCode: "71515",
        notes: "",
      },
    });

    // The cart is cleared once the order exists.
    await waitFor(() => {
      expect(JSON.parse(window.localStorage.getItem("cart") ?? "[]")).toEqual([]);
    });
  });

  it("shows the API error and keeps the cart when the order fails", async () => {
    const user = userEvent.setup();
    stubFetch({
      order: () =>
        jsonResponse(
          {
            error: "Validation failed",
            fields: [{ field: "items", message: "Your cart is empty" }],
          },
          400
        ),
    });

    renderCheckout([makeCartItem({ product: makeProduct({ id: 1 }) })]);

    await fillAddress(user);
    await fillCard(user);
    await user.click(screen.getByRole("button", { name: /place order/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Validation failed"
    );
    expect(screen.queryByText("Order placed")).not.toBeInTheDocument();
    expect(JSON.parse(window.localStorage.getItem("cart") ?? "[]")).toHaveLength(
      1
    );
  });

  it("says which line ran out of stock when the order is rejected", async () => {
    const user = userEvent.setup();
    stubFetch({
      order: () =>
        jsonResponse(
          {
            error: "Not enough stock",
            fields: [{ field: "items", message: "Only 2 left of White Couch" }],
          },
          409
        ),
    });

    renderCheckout([makeCartItem({ product: makeProduct({ id: 23 }) })]);

    await fillAddress(user);
    await fillCard(user);
    await user.click(screen.getByRole("button", { name: /place order/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Not enough stock: Only 2 left of White Couch"
    );
    expect(JSON.parse(window.localStorage.getItem("cart") ?? "[]")).toHaveLength(
      1
    );
  });

  it("will not place an order until the card details are filled in", async () => {
    const user = userEvent.setup();
    const fetchMock = stubFetch();

    renderCheckout([makeCartItem({ product: makeProduct({ id: 1 }) })]);

    await fillAddress(user);
    await user.click(
      await screen.findByRole("button", { name: /place order/i })
    );

    expect(screen.getByText("Card number is required")).toBeInTheDocument();
    expect(
      screen.getByText("Choose the expiry month and year")
    ).toBeInTheDocument();
    expect(
      screen.getByText("CVV is the 3 or 4 digits on the back")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Enter the name printed on the card")
    ).toBeInTheDocument();
    // No order was placed.
    expect(orderCalls(fetchMock)).toHaveLength(0);
  });

  it("asks for the delivery address before it will place the order", async () => {
    const user = userEvent.setup();
    const fetchMock = stubFetch();

    renderCheckout([makeCartItem({ product: makeProduct({ id: 1 }) })]);

    await user.click(
      await screen.findByRole("button", { name: /place order/i })
    );

    expect(
      screen.getByText("Enter a phone number the courier can call")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Enter the street and building number")
    ).toBeInTheDocument();
    expect(screen.getByText("Enter the city")).toBeInTheDocument();
    expect(screen.getByText("Enter the postal code")).toBeInTheDocument();
    expect(orderCalls(fetchMock)).toHaveLength(0);
  });

  it("keeps the payment form back when a line is already over stock", async () => {
    stubFetch({ validate: (init) => validationFrom(init, 2) });

    renderCheckout([
      makeCartItem({
        product: makeProduct({ id: 23, name: "White Couch" }),
        quantity: 5,
      }),
    ]);

    expect(
      await screen.findByText("Your cart needs a change")
    ).toBeInTheDocument();
    expect(screen.getByText(/White Couch: only 2 left/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Back to cart/i })).toHaveAttribute(
      "href",
      "/cart"
    );
    expect(screen.queryByPlaceholderText("Card Number")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /place order/i })
    ).not.toBeInTheDocument();
  });

  it("asks for a product before checking out an empty cart", async () => {
    stubFetch();

    renderCheckout([]);

    expect(screen.getByText("Your cart is empty")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /place order/i })).not.toBeInTheDocument();
  });
});
