import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import ProductCard from "./ProductCard";
import { CartProvider, useCart } from "../context/CartContext";
import { WishlistProvider, useWishlist } from "../context/WishlistContext";
import { makeProduct } from "../test/fixtures";
import type { Product } from "../types";

function stubCatalog(products: Product[]) {
  vi.stubGlobal(
    "fetch",
    vi.fn(
      async () =>
        ({
          ok: true,
          status: 200,
          json: async () => products,
        }) as unknown as Response
    )
  );
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function CartProbe() {
  const { totalProducts, totalPrice } = useCart();

  return <p data-testid="cart-probe">{`${totalProducts}:${totalPrice}`}</p>;
}

function WishlistProbe() {
  const { count } = useWishlist();

  return <p data-testid="wishlist-probe">{count}</p>;
}

function renderCard(product: Product) {
  stubCatalog([product]);

  return render(
    <MemoryRouter>
      <CartProvider>
        <WishlistProvider>
          <ProductCard product={product} />
          <CartProbe />
          <WishlistProbe />
        </WishlistProvider>
      </CartProvider>
    </MemoryRouter>
  );
}

describe("ProductCard", () => {
  it("shows the product details and links to its page", () => {
    const product = makeProduct({ id: 4, name: "Trail Runner", price: 275 });

    renderCard(product);

    expect(screen.getByText("Trail Runner")).toBeInTheDocument();
    expect(screen.getByText("$275")).toBeInTheDocument();
    expect(screen.getByText("(2,000)")).toBeInTheDocument();
    expect(screen.getByRole("link")).toHaveAttribute("href", "/product/4");
  });

  it("adds the product to the cart and counts repeats as quantity", async () => {
    const user = userEvent.setup();
    const product = makeProduct({ id: 4, price: 275 });

    renderCard(product);

    expect(screen.getByTestId("cart-probe")).toHaveTextContent("0:0");

    await user.click(screen.getByRole("button", { name: /add to cart/i }));
    expect(screen.getByTestId("cart-probe")).toHaveTextContent("1:275");

    await user.click(screen.getByRole("button", { name: /add to cart/i }));
    expect(screen.getByTestId("cart-probe")).toHaveTextContent("2:550");
  });

  it("toggles the wishlist label without touching the cart", async () => {
    const user = userEvent.setup();

    renderCard(makeProduct());

    const wishlist = screen.getByRole("button", { name: /add to favorite/i });
    await user.click(wishlist);

    expect(
      screen.getByRole("button", { name: /added to favorite/i })
    ).toBeInTheDocument();
    expect(screen.getByTestId("cart-probe")).toHaveTextContent("0:0");
    expect(screen.getByTestId("wishlist-probe")).toHaveTextContent("1");
  });

  it("keeps every card of the same product in sync", async () => {
    const user = userEvent.setup();
    const product = makeProduct({ id: 7, name: "Trail Runner" });
    stubCatalog([product]);

    render(
      <MemoryRouter>
        <CartProvider>
          <WishlistProvider>
            <ProductCard product={product} />
            <ProductCard product={product} />
            <WishlistProbe />
          </WishlistProvider>
        </CartProvider>
      </MemoryRouter>
    );

    const [first, second] = screen.getAllByRole("button", {
      name: /add to favorite/i,
    });

    await user.click(first!);

    expect(
      screen.getAllByRole("button", { name: /added to favorite/i })
    ).toHaveLength(2);
    expect(second).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByTestId("wishlist-probe")).toHaveTextContent("1");
  });
});
