import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import WishlistPage from "./WishlistPage";
import { CartProvider, useCart } from "../context/CartContext";
import { WishlistProvider } from "../context/WishlistContext";
import { makeProduct } from "../test/fixtures";
import type { Product } from "../types";

const ONE = makeProduct({ id: 1, name: "Trail Runner", price: 275 });
const TWO = makeProduct({ id: 2, name: "Court Shoe", price: 150 });
const CATALOG: Product[] = [ONE, TWO];

function stubCatalog(products: Product[] = CATALOG) {
  const fetchMock = vi.fn(
    async () =>
      ({
        ok: true,
        status: 200,
        json: async () => products,
      }) as unknown as Response
  );
  vi.stubGlobal("fetch", fetchMock);

  return fetchMock;
}

function CartProbe() {
  const { totalProducts, totalPrice } = useCart();

  return <p data-testid="cart-probe">{`${totalProducts}:${totalPrice}`}</p>;
}

function renderPage() {
  return render(
    <MemoryRouter>
      <CartProvider>
        <WishlistProvider>
          <WishlistPage />
          <CartProbe />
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

describe("WishlistPage", () => {
  it("lists the saved products in saved order", async () => {
    stubCatalog();
    window.localStorage.setItem("wishlist", JSON.stringify([2, 1]));

    renderPage();

    const items = await screen.findAllByRole("listitem");

    expect(items).toHaveLength(2);
    expect(within(items[0]!).getByText("Court Shoe")).toBeInTheDocument();
    expect(within(items[0]!).getByText("$150")).toBeInTheDocument();
    expect(within(items[1]!).getByText("Trail Runner")).toBeInTheDocument();
    expect(screen.getByText("2 saved products")).toBeInTheDocument();
  });

  it("removes a product and keeps the rest", async () => {
    const user = userEvent.setup();
    stubCatalog();
    window.localStorage.setItem("wishlist", JSON.stringify([1, 2]));

    renderPage();

    const first = (await screen.findAllByRole("listitem"))[0]!;
    await user.click(within(first).getByRole("button", { name: /remove/i }));

    await waitFor(() => {
      expect(screen.getAllByRole("listitem")).toHaveLength(1);
    });
    expect(screen.queryByText("Trail Runner")).not.toBeInTheDocument();
    expect(screen.getByText("1 saved product")).toBeInTheDocument();
    expect(window.localStorage.getItem("wishlist")).toBe("[2]");
  });

  it("adds a saved product to the cart", async () => {
    const user = userEvent.setup();
    stubCatalog();
    window.localStorage.setItem("wishlist", JSON.stringify([1]));

    renderPage();

    const row = (await screen.findAllByRole("listitem"))[0]!;
    await user.click(within(row).getByRole("button", { name: /add to cart/i }));

    expect(screen.getByTestId("cart-probe")).toHaveTextContent("1:275");
    // Saving for later and buying are separate lists: the cart never empties it.
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    expect(window.localStorage.getItem("wishlist")).toBe("[1]");
  });

  it("shows the empty state without asking the API for anything", async () => {
    const fetchMock = stubCatalog();

    renderPage();

    expect(await screen.findByText("Your wishlist is empty")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /browse products/i })).toHaveAttribute(
      "href",
      "/"
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("explains a catalog failure and retries", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("Failed to load products");
      })
    );
    window.localStorage.setItem("wishlist", JSON.stringify([1]));

    renderPage();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "We could not load your wishlist."
    );

    stubCatalog();
    await user.click(screen.getByRole("button", { name: /try again/i }));

    expect(await screen.findByText("Trail Runner")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
