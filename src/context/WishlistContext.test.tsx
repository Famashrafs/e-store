import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { WishlistProvider, useWishlist } from "./WishlistContext";
import { makeProduct } from "../test/fixtures";
import type { Product } from "../types";

const ONE = makeProduct({ id: 1, name: "Trail Runner", price: 275 });
const TWO = makeProduct({ id: 2, name: "Court Shoe", price: 150 });
const CATALOG: Product[] = [ONE, TWO];

function jsonResponse(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as unknown as Response;
}

function stubCatalog(products: Product[] = CATALOG) {
  const fetchMock = vi.fn(async () => jsonResponse(products));
  vi.stubGlobal("fetch", fetchMock);

  return fetchMock;
}

function Probe() {
  const {
    ids,
    products,
    count,
    loading,
    error,
    isWishlisted,
    toggleWishlist,
    removeFromWishlist,
    refresh,
  } = useWishlist();

  return (
    <div>
      <p data-testid="ids">{ids.join(",")}</p>
      <p data-testid="names">{products.map((product) => product.name).join(",")}</p>
      <p data-testid="count">{count}</p>
      <p data-testid="state">{loading ? "loading" : error ? "error" : "ready"}</p>
      <p data-testid="has-one">{isWishlisted(1) ? "yes" : "no"}</p>
      <button onClick={() => toggleWishlist(1)}>toggle-one</button>
      <button onClick={() => toggleWishlist(2)}>toggle-two</button>
      <button onClick={() => removeFromWishlist(1)}>remove-one</button>
      <button onClick={refresh}>refresh</button>
    </div>
  );
}

function renderWishlist() {
  return render(
    <WishlistProvider>
      <Probe />
    </WishlistProvider>
  );
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("WishlistProvider", () => {
  it("starts empty and makes no catalog request", () => {
    const fetchMock = stubCatalog();

    renderWishlist();

    expect(screen.getByTestId("ids")).toHaveTextContent("");
    expect(screen.getByTestId("count")).toHaveTextContent("0");
    expect(screen.getByTestId("state")).toHaveTextContent("ready");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("saves a toggled product under its own key, newest first", async () => {
    const user = userEvent.setup();
    stubCatalog();

    renderWishlist();

    await user.click(screen.getByRole("button", { name: "toggle-one" }));
    await user.click(screen.getByRole("button", { name: "toggle-two" }));

    expect(screen.getByTestId("ids")).toHaveTextContent("2,1");
    expect(screen.getByTestId("count")).toHaveTextContent("2");
    expect(window.localStorage.getItem("wishlist")).toBe("[2,1]");
    expect(window.localStorage.getItem("cart")).toBeNull();
  });

  it("toggles a saved product back off", async () => {
    const user = userEvent.setup();
    stubCatalog();

    renderWishlist();

    await user.click(screen.getByRole("button", { name: "toggle-one" }));
    expect(screen.getByTestId("has-one")).toHaveTextContent("yes");

    await user.click(screen.getByRole("button", { name: "toggle-one" }));
    expect(screen.getByTestId("has-one")).toHaveTextContent("no");
    expect(screen.getByTestId("ids")).toHaveTextContent("");
  });

  it("removes a saved product", async () => {
    const user = userEvent.setup();
    stubCatalog();
    window.localStorage.setItem("wishlist", JSON.stringify([1, 2]));

    renderWishlist();

    await user.click(screen.getByRole("button", { name: "remove-one" }));

    expect(screen.getByTestId("ids")).toHaveTextContent("2");
    expect(window.localStorage.getItem("wishlist")).toBe("[2]");
  });

  it("resolves the saved ids against the catalog", async () => {
    stubCatalog();
    window.localStorage.setItem("wishlist", JSON.stringify([2, 1]));

    renderWishlist();

    await waitFor(() => {
      expect(screen.getByTestId("names")).toHaveTextContent("Court Shoe,Trail Runner");
    });
  });

  it("drops saved ids the catalog does not have", async () => {
    stubCatalog();
    window.localStorage.setItem("wishlist", JSON.stringify([1, 42]));

    renderWishlist();

    await waitFor(() => {
      expect(screen.getByTestId("ids")).toHaveTextContent("1");
    });
    await waitFor(() => {
      expect(window.localStorage.getItem("wishlist")).toBe("[1]");
    });
    expect(screen.getByTestId("names")).toHaveTextContent("Trail Runner");
  });

  it("ignores anything in storage that is not a product id", async () => {
    stubCatalog();
    window.localStorage.setItem(
      "wishlist",
      JSON.stringify([1, "2", -3, 1.5, null, 1])
    );

    renderWishlist();

    await waitFor(() => {
      expect(screen.getByTestId("ids")).toHaveTextContent("1");
    });
  });

  it("survives a broken storage value", () => {
    stubCatalog();
    window.localStorage.setItem("wishlist", "{not json");

    renderWishlist();

    expect(screen.getByTestId("count")).toHaveTextContent("0");
  });

  it("keeps the saved ids and offers a retry when the catalog fails", async () => {
    const user = userEvent.setup();
    const failing = vi.fn(async () => {
      throw new Error("Failed to load products");
    });
    vi.stubGlobal("fetch", failing);
    window.localStorage.setItem("wishlist", JSON.stringify([1]));

    renderWishlist();

    await waitFor(() => {
      expect(screen.getByTestId("state")).toHaveTextContent("error");
    });
    expect(screen.getByTestId("ids")).toHaveTextContent("1");
    expect(window.localStorage.getItem("wishlist")).toBe("[1]");

    stubCatalog();
    await user.click(screen.getByRole("button", { name: "refresh" }));

    await waitFor(() => {
      expect(screen.getByTestId("names")).toHaveTextContent("Trail Runner");
    });
    expect(screen.getByTestId("state")).toHaveTextContent("ready");
  });
});
