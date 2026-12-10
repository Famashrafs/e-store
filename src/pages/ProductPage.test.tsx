import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import ProductPage from "./ProductPage";
import { CartProvider, useCart } from "../context/CartContext";
import { WishlistProvider } from "../context/WishlistContext";
import { makeProduct } from "../test/fixtures";
import type { Product } from "../types";

const PRODUCT = makeProduct({
  id: 1,
  name: "Trail Runner",
  brand: "Eezey",
  price: 200,
  rating: 4.6,
  ratingCount: "(128)",
  stock: 5,
  description: "A soft faux-fur jacket with side pockets.",
});

const SAME_BRAND = makeProduct({
  id: 2,
  name: "Fur Hood",
  brand: "Eezey",
  category: "new",
  rating: 4.2,
});
const SAME_CATEGORY = makeProduct({
  id: 3,
  name: "Court Shoe",
  brand: "Stride",
  category: "best",
  rating: 4.9,
});
const UNRELATED = makeProduct({
  id: 4,
  name: "Gaming Laptop",
  brand: "Volt",
  category: "sale",
});

function jsonResponse(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as unknown as Response;
}

function stubApi(options: {
  product?: Product | null;
  catalog?: Product[];
}) {
  const { product = PRODUCT, catalog = [PRODUCT, SAME_BRAND, SAME_CATEGORY, UNRELATED] } =
    options;

  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    if (url.includes("/api/cart/validate")) {
      const body = JSON.parse(String(init?.body ?? "{}")) as {
        items?: Array<{ productId: number; quantity: number }>;
      };
      const lines = (body.items ?? []).map((item) => {
        const found =
          catalog.find((entry) => entry.id === item.productId) ?? product;
        const available = found?.stock ?? 0;
        const status =
          available === 0
            ? "out-of-stock"
            : available < item.quantity
              ? "insufficient"
              : "ok";

        return {
          productId: item.productId,
          name: found?.name ?? null,
          requested: item.quantity,
          available,
          status,
          ok: status === "ok",
        };
      });

      return jsonResponse({ ok: lines.every((line) => line.ok), lines });
    }

    if (url.includes("/api/products/")) {
      return product
        ? jsonResponse(product)
        : jsonResponse({ error: "Product not found" }, 404);
    }

    return jsonResponse(catalog);
  });

  vi.stubGlobal("fetch", fetchMock);

  return fetchMock;
}

function CartProbe() {
  const { totalProducts, totalPrice } = useCart();

  return <p data-testid="cart-probe">{`${totalProducts}:${totalPrice}`}</p>;
}

function renderPage(id = "1") {
  return render(
    <MemoryRouter initialEntries={[`/product/${id}`]}>
      <CartProvider>
        <WishlistProvider>
          <Routes>
            <Route path="/product/:id" element={<ProductPage />} />
            <Route path="/shop" element={<p>shop page</p>} />
          </Routes>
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

describe("ProductPage", () => {
  it("shows the product, its brand, stock and real rating", async () => {
    stubApi({});

    renderPage();

    expect(
      await screen.findByRole("heading", { name: /Trail Runner/i })
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Eezey" })).toHaveAttribute(
      "href",
      "/shop?brand=Eezey"
    );
    expect(screen.getAllByText("5 in stock")[0]).toBeInTheDocument();
    expect(
      screen.getByText("4.6 out of 5 · (128) ratings")
    ).toBeInTheDocument();
    expect(
      screen.getByText("A soft faux-fur jacket with side pockets.")
    ).toBeInTheDocument();
    expect(screen.getByText("EST-0001")).toBeInTheDocument();
  });

  it("has no dead compare button and no fake review form", async () => {
    stubApi({});

    renderPage();
    await screen.findByRole("heading", { name: /Trail Runner/i });

    expect(screen.queryByRole("button", { name: /compare/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /write review/i })).not.toBeInTheDocument();
    expect(
      screen.getByText(/Written reviews are not collected on this site yet/i)
    ).toBeInTheDocument();
  });

  it("shows a real not-found state for an unknown product", async () => {
    stubApi({ product: null });

    renderPage("999");

    expect(
      await screen.findByRole("heading", { name: "Product not found" })
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /browse all products/i })).toHaveAttribute(
      "href",
      "/shop"
    );
    expect(screen.queryByText("$0")).not.toBeInTheDocument();
  });

  it("adds the chosen quantity to the cart and confirms it", async () => {
    const user = userEvent.setup();
    stubApi({});

    renderPage();
    await screen.findByRole("heading", { name: /Trail Runner/i });

    expect(screen.getByTestId("cart-probe")).toHaveTextContent("0:0");

    await user.click(screen.getByRole("button", { name: "Increase quantity" }));
    await user.click(screen.getByRole("button", { name: "Increase quantity" }));
    // The first match is the page's own button; the related cards come after.
    await user.click(
      screen.getAllByRole("button", { name: /add to cart/i })[0]!
    );

    expect(screen.getByTestId("cart-probe")).toHaveTextContent("3:600");
    expect(screen.getByText("Added 3 to your cart")).toBeInTheDocument();
  });

  it("never lets the quantity pass the available stock", async () => {
    const user = userEvent.setup();
    stubApi({ product: makeProduct({ id: 1, name: "Trail Runner", stock: 2 }) });

    renderPage();
    await screen.findByRole("heading", { name: /Trail Runner/i });

    await user.click(screen.getByRole("button", { name: "Increase quantity" }));
    await user.click(screen.getByRole("button", { name: "Increase quantity" }));

    expect(screen.getByText("2")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Increase quantity" })
    ).toBeDisabled();
  });

  it("blocks adding an out-of-stock product", async () => {
    stubApi({ product: makeProduct({ id: 1, name: "Trail Runner", stock: 0 }) });

    renderPage();
    await screen.findByRole("heading", { name: /Trail Runner/i });

    expect(screen.getAllByText("out of stock")[0]).toBeInTheDocument();
    expect(
      screen.getAllByRole("button", { name: /add to cart/i })[0]
    ).toBeDisabled();
  });

  it("offers related products from the same brand or category", async () => {
    stubApi({});

    renderPage();
    await screen.findByRole("heading", { name: /Trail Runner/i });

    await waitFor(() => {
      expect(screen.getByText("Fur Hood")).toBeInTheDocument();
    });
    expect(screen.getByText("Court Shoe")).toBeInTheDocument();
    expect(screen.queryByText("Gaming Laptop")).not.toBeInTheDocument();
  });

  it("copies the link when the browser cannot share", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn(async () => {});
    stubApi({});
    Object.defineProperty(window.navigator, "share", {
      value: undefined,
      configurable: true,
    });
    Object.defineProperty(window.navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    renderPage();
    await screen.findByRole("heading", { name: /Trail Runner/i });

    await user.click(screen.getByRole("button", { name: /share/i }));

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith(window.location.href);
    });
    expect(screen.getByText("Link copied")).toBeInTheDocument();
  });

  it("shows thumbnails only when the product has more than one image", async () => {
    stubApi({
      product: makeProduct({
        id: 1,
        name: "Trail Runner",
        images: ["/img/cards/best-1.jpg", "/img/cards/best-2.jpg"],
      }),
    });

    renderPage();
    await screen.findByRole("heading", { name: /Trail Runner/i });

    expect(
      screen.getByRole("button", { name: "Show image 2 of 2" })
    ).toBeInTheDocument();
  });

  it("moves the gallery to the clicked thumbnail", async () => {
    const user = userEvent.setup();
    stubApi({
      product: makeProduct({
        id: 1,
        name: "Trail Runner",
        images: [
          "/img/cards/best-1.jpg",
          "/img/cards/best-2.jpg",
          "/img/cards/best-3.jpg",
        ],
      }),
    });

    renderPage();
    await screen.findByRole("heading", { name: /Trail Runner/i });

    const strip = () => screen.getByAltText("Trail Runner, picture 1").parentElement;

    expect(strip()).toHaveStyle({ transform: "translateX(-0%)" });

    await user.click(screen.getByRole("button", { name: "Show image 3 of 3" }));

    expect(strip()).toHaveStyle({ transform: "translateX(-200%)" });
    expect(
      screen.getByRole("button", { name: "Show image 3 of 3" })
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByRole("button", { name: "Show image 1 of 3" })
    ).toHaveAttribute("aria-pressed", "false");
  });

  it("refuses to add more than the live stock and says why", async () => {
    const user = userEvent.setup();
    const scarce = makeProduct({ id: 1, name: "Trail Runner", stock: 2 });
    stubApi({ product: scarce, catalog: [scarce] });

    window.localStorage.setItem(
      "cart",
      JSON.stringify([
        { productId: 1, product: scarce, quantity: 1 },
      ])
    );

    renderPage();
    await screen.findByRole("heading", { name: /Trail Runner/i });

    // One is already in the cart, so adding two more would be three of two.
    await user.click(
      screen.getByRole("button", { name: "Increase quantity" })
    );
    await user.click(screen.getByRole("button", { name: /add to cart/i }));

    expect(
      await screen.findByText("Only 2 left, and 1 is already in your cart")
    ).toBeInTheDocument();
    expect(screen.getByTestId("cart-probe")).toHaveTextContent("1:200");
  });

  it("shows no thumbnails for a single-image product", async () => {
    stubApi({});

    renderPage();
    await screen.findByRole("heading", { name: /Trail Runner/i });

    expect(
      screen.queryByRole("button", { name: /Show image/i })
    ).not.toBeInTheDocument();
  });

  it("shows no colour or size row for a product that has neither", async () => {
    stubApi({});

    renderPage();
    await screen.findByRole("heading", { name: /Trail Runner/i });

    // A chair has no colourways and no sizes, so neither row is invented.
    expect(screen.queryByText(/^Colour$/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/^Size$/i)).not.toBeInTheDocument();
  });

  it("shows the colours the product really comes in and switches the photo", async () => {
    const user = userEvent.setup();
    const coloured = makeProduct({
      id: 1,
      name: "Trail Runner",
      brand: "Eezey",
      images: ["/img/cards/best-1.jpg", "/img/cards/best-2.jpg"],
      colors: [
        { name: "Black", hex: "#111111" },
        { name: "Ecru", hex: "#e8e0d0", image: "/img/cards/ecru.jpg" },
      ],
      sizes: ["S", "M", "L"],
    });
    stubApi({ product: coloured, catalog: [coloured] });

    renderPage();
    await screen.findByRole("heading", { name: /Trail Runner/i });

    expect(screen.getByRole("button", { name: "Colour Black" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(screen.getByRole("button", { name: "Size M" })).toBeInTheDocument();

    // The colourway with its own photo takes over the main picture.
    await user.click(screen.getByRole("button", { name: "Colour Ecru" }));
    expect(screen.getByAltText("Trail Runner in Ecru")).toHaveAttribute(
      "src",
      "/img/cards/ecru.jpg"
    );

    // The colourway with no photo of its own keeps the product's own picture
    // instead of borrowing a photo of a different colour.
    await user.click(screen.getByRole("button", { name: "Colour Black" }));
    expect(
      screen.queryByAltText("Trail Runner in Black")
    ).not.toBeInTheDocument();
    expect(screen.getByAltText("Trail Runner, picture 1")).toHaveAttribute(
      "src",
      "/img/cards/best-1.jpg"
    );
  });
});
