import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router-dom";
import ShopPage from "./ShopPage";
import { CartProvider } from "../context/CartContext";
import { WishlistProvider } from "../context/WishlistContext";
import { makeProduct } from "../test/fixtures";
import type { Product, ProductFacets } from "../types";

const NIKE = makeProduct({
  id: 9,
  name: "Nike Hoddies",
  brand: "Nike",
  price: 150,
});
const PULSE = makeProduct({ id: 14, name: "Earbuds", brand: "Pulse", price: 50 });

const FACETS: ProductFacets = {
  brands: ["Nike", "Pulse"],
  priceMin: 50,
  priceMax: 150,
  total: 2,
};

function LocationProbe() {
  const location = useLocation();

  return <p data-testid="location">{location.search}</p>;
}

function stubApi(products: Product[] = [NIKE, PULSE]) {
  const fetchMock = vi.fn(async (url: string) => {
    const body = url.includes("/facets") ? FACETS : products;

    return {
      ok: true,
      status: 200,
      json: async () => body,
    } as unknown as Response;
  });

  vi.stubGlobal("fetch", fetchMock);

  return fetchMock;
}

function productCalls(fetchMock: ReturnType<typeof stubApi>): string[] {
  return fetchMock.mock.calls
    .map((call) => String(call[0]))
    .filter((url) => url.startsWith("/api/products") && !url.includes("/facets"));
}

function renderShop(entry = "/shop") {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <CartProvider>
        <WishlistProvider>
          <ShopPage />
          <LocationProbe />
        </WishlistProvider>
      </CartProvider>
    </MemoryRouter>
  );
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("ShopPage", () => {
  it("asks the API for exactly the filters in the URL", async () => {
    const fetchMock = stubApi();

    renderShop("/shop?category=best&sort=price-asc");

    await screen.findByText("Nike Hoddies");
    expect(productCalls(fetchMock)).toEqual([
      "/api/products?category=best&sort=price-asc",
    ]);
  });

  it("shows the products, their count and the brands from the API", async () => {
    stubApi();

    renderShop();

    expect(await screen.findByText("Nike Hoddies")).toBeInTheDocument();
    expect(screen.getByText("Earbuds")).toBeInTheDocument();
    expect(screen.getByText("2 products")).toBeInTheDocument();
    expect(await screen.findByLabelText("Nike")).toBeInTheDocument();
    expect(screen.getByLabelText("Pulse")).toBeInTheDocument();
  });

  it("puts a brand filter in the URL and refetches", async () => {
    const user = userEvent.setup();
    const fetchMock = stubApi();

    renderShop();
    await screen.findByText("Nike Hoddies");

    await user.click(screen.getByLabelText("Nike"));

    await waitFor(() => {
      expect(screen.getByTestId("location")).toHaveTextContent("?brand=Nike");
    });
    await waitFor(() => {
      expect(productCalls(fetchMock).at(-1)).toBe("/api/products?brand=Nike");
    });
  });

  it("puts the sort in the URL", async () => {
    const user = userEvent.setup();
    stubApi();

    renderShop();
    await screen.findByText("Nike Hoddies");

    await user.selectOptions(screen.getByLabelText("Sort"), "rating");

    await waitFor(() => {
      expect(screen.getByTestId("location")).toHaveTextContent("?sort=rating");
    });
  });

  it("puts the price range in the URL", async () => {
    const user = userEvent.setup();
    stubApi();

    renderShop();
    await screen.findByText("Nike Hoddies");

    await user.type(screen.getByLabelText("Min"), "100");
    await user.type(screen.getByLabelText("Max"), "400");
    await user.click(screen.getByRole("button", { name: "Apply price" }));

    await waitFor(() => {
      expect(screen.getByTestId("location")).toHaveTextContent(
        "?minPrice=100&maxPrice=400"
      );
    });
  });

  it("clears every filter but keeps the search and the category", async () => {
    const user = userEvent.setup();
    stubApi();

    renderShop("/shop?q=nike&category=best&brand=Nike&inStock=true");
    await screen.findByText("Nike Hoddies");

    await user.click(screen.getByRole("button", { name: "Clear all" }));

    await waitFor(() => {
      expect(screen.getByTestId("location")).toHaveTextContent(
        "?q=nike&category=best"
      );
    });
  });

  it("marks the active category as pressed", async () => {
    stubApi();

    renderShop("/shop?category=new");

    expect(screen.getByRole("button", { name: "New Arrival" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(screen.getByRole("button", { name: "All" })).toHaveAttribute(
      "aria-pressed",
      "false"
    );
  });

  it("explains an empty result set", async () => {
    stubApi([]);

    renderShop("/shop?brand=Nike");

    expect(
      await screen.findByText("No products match these filters")
    ).toBeInTheDocument();
    expect(screen.getByText("0 products")).toBeInTheDocument();
  });

  it("shows the API error instead of an empty grid", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("Failed to load products");
      })
    );

    renderShop();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "We could not load products."
    );
  });
});
