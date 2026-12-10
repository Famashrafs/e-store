import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import AdminPage from "./AdminPage";
import { makeProduct } from "../test/fixtures";
import type { Order } from "../types";

function jsonResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as unknown as Response;
}

type Handler = (url: string, init?: RequestInit) => Response | undefined;

function stubApi(handler: Handler) {
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    const response = handler(url, init);

    if (!response) {
      throw new Error(`Unexpected request: ${init?.method ?? "GET"} ${url}`);
    }

    return response;
  });

  vi.stubGlobal("fetch", fetchMock);

  return fetchMock;
}

const order: Order = {
  id: "order-64b7f1c2f1a2b3c4d5e6f7a8",
  items: [
    {
      productId: 1,
      name: "Test Shoe",
      image: "/img/cards/best-1.jpg",
      unitPrice: 100,
      quantity: 2,
      lineTotal: 200,
    },
  ],
  totals: { subtotal: 200, discount: 0, tax: 0, total: 200 },
  status: "pending",
  shippingAddress: {
    fullName: "Fam Ashraf",
    phone: "+20 100 145 9720",
    street: "24 Sharia El-Geish",
    city: "Assiut",
    postalCode: "71515",
    notes: "",
  },
  createdAt: "2026-12-09T08:00:00.000Z",
};

function renderPage() {
  return render(
    <MemoryRouter>
      <AdminPage />
    </MemoryRouter>
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("AdminPage", () => {
  it("shows each product's stock and saves a new number", async () => {
    const user = userEvent.setup();
    const product = makeProduct({ id: 1, name: "Test Shoe", stock: 12 });

    const fetchMock = stubApi((url, init) => {
      if (url === "/api/admin/products" && (init?.method ?? "GET") === "GET") {
        return jsonResponse(200, [product]);
      }
      if (url === "/api/admin/orders") {
        return jsonResponse(200, { orders: [] });
      }
      if (url === "/api/admin/products/1/stock" && init?.method === "PATCH") {
        return jsonResponse(200, { ...product, stock: 40 });
      }
      return undefined;
    });

    renderPage();

    const input = await screen.findByLabelText("Stock for Test Shoe");
    expect(input).toHaveValue("12");

    await user.clear(input);
    await user.type(input, "40");
    await user.click(screen.getByRole("button", { name: /^save$/i }));

    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent("Saved");
    });

    const patch = fetchMock.mock.calls.find(
      ([, init]) => (init as RequestInit | undefined)?.method === "PATCH"
    );

    expect(patch?.[0]).toBe("/api/admin/products/1/stock");
    expect((patch?.[1] as RequestInit).body).toBe(JSON.stringify({ stock: 40 }));
    expect(input).toHaveValue("40");
  });

  it("replaces the stock number when you click the field and type", async () => {
    const user = userEvent.setup();
    const product = makeProduct({ id: 1, name: "Test Shoe", stock: 12 });

    stubApi((url, init) => {
      if (url === "/api/admin/products" && (init?.method ?? "GET") === "GET") {
        return jsonResponse(200, [product]);
      }
      if (url === "/api/admin/orders") {
        return jsonResponse(200, { orders: [] });
      }
      if (url === "/api/admin/products/1/stock" && init?.method === "PATCH") {
        return jsonResponse(200, { ...product, stock: 40 });
      }
      return undefined;
    });

    renderPage();

    const input = await screen.findByLabelText("Stock for Test Shoe");
    expect(input).toHaveValue("12");

    // Click straight into the field and type, without clearing it first.
    await user.click(input);
    await user.type(input, "40");

    expect(input).toHaveValue("40");
  });

  it("keeps an order until the second click, then cancels it", async () => {
    const user = userEvent.setup();
    const product = makeProduct({ id: 1, stock: 10 });

    const fetchMock = stubApi((url, init) => {
      if (url === "/api/admin/products") {
        return jsonResponse(200, [product]);
      }
      if (url === "/api/admin/orders") {
        return jsonResponse(200, { orders: [order] });
      }
      if (
        url === `/api/admin/orders/${order.id}/cancel` &&
        init?.method === "POST"
      ) {
        return jsonResponse(200, {
          order: { ...order, status: "cancelled" as const },
        });
      }
      return undefined;
    });

    renderPage();

    await user.click(await screen.findByRole("button", { name: /cancel order/i }));
    expect(screen.getByText("pending")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /yes, cancel/i }));

    await waitFor(() => {
      expect(screen.getByText("cancelled")).toBeInTheDocument();
    });

    expect(
      fetchMock.mock.calls.some(
        ([url, init]) =>
          url === `/api/admin/orders/${order.id}/cancel` &&
          (init as RequestInit | undefined)?.method === "POST"
      )
    ).toBe(true);
    // Cancelling returns stock, so the page re-reads the catalog.
    expect(
      fetchMock.mock.calls.filter(([url]) => url === "/api/admin/products")
    ).toHaveLength(2);
  });

  it("tells a customer the account is not an admin", async () => {
    stubApi((url) => {
      if (url === "/api/admin/products") {
        return jsonResponse(403, { error: "This account is not an admin" });
      }
      if (url === "/api/admin/orders") {
        return jsonResponse(403, { error: "This account is not an admin" });
      }
      return undefined;
    });

    renderPage();

    expect(await screen.findByText("Not an admin account")).toBeInTheDocument();
  });

  it("asks a signed-out visitor to sign in", async () => {
    stubApi((url) => {
      if (url === "/api/admin/products" || url === "/api/admin/orders") {
        return jsonResponse(401, { error: "You need to sign in" });
      }
      return undefined;
    });

    renderPage();

    expect(await screen.findByText("Sign in first")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /sign in/i })).toHaveAttribute(
      "href",
      "/login"
    );
  });
});
