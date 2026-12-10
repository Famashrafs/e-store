import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import Hero from "./Hero";
import { makeProduct } from "../test/fixtures";

const PRODUCTS = [
  makeProduct({
    id: 1,
    name: "Best Coat",
    category: "best",
    description: "A warm coat for cold days.",
  }),
  makeProduct({
    id: 2,
    name: "New Shoe",
    category: "new",
    description: "A light shoe for long walks.",
  }),
  makeProduct({
    id: 3,
    name: "Sale Bag",
    category: "sale",
    description: "A roomy bag for the weekend.",
  }),
];

function stubProducts() {
  vi.stubGlobal(
    "fetch",
    vi.fn(
      async () =>
        ({
          ok: true,
          status: 200,
          json: async () => PRODUCTS,
        }) as unknown as Response
    )
  );
}

function renderHero() {
  return render(
    <MemoryRouter>
      <Hero />
    </MemoryRouter>
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Hero", () => {
  it("shows one slide per category and starts on the first", async () => {
    stubProducts();
    renderHero();

    expect(
      await screen.findByRole("heading", { name: "Best sellers, in stock." })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Go to slide 3 of 3" })
    ).toBeInTheDocument();
    expect(screen.getByText("A warm coat for cold days.")).toBeInTheDocument();
  });

  it("moves to the next slide with the arrow", async () => {
    const user = userEvent.setup();
    stubProducts();
    renderHero();

    await screen.findByRole("heading", { name: "Best sellers, in stock." });
    await user.click(screen.getByRole("button", { name: "Next slide" }));

    expect(
      screen.getByRole("heading", { name: "New arrivals, in stock." })
    ).toBeInTheDocument();
  });

  it("wraps around to the last slide from the first", async () => {
    const user = userEvent.setup();
    stubProducts();
    renderHero();

    await screen.findByRole("heading", { name: "Best sellers, in stock." });
    await user.click(screen.getByRole("button", { name: "Previous slide" }));

    expect(
      screen.getByRole("heading", { name: "On sale, in stock." })
    ).toBeInTheDocument();
  });

  it("jumps straight to a slide from its dot", async () => {
    const user = userEvent.setup();
    stubProducts();
    renderHero();

    await screen.findByRole("heading", { name: "Best sellers, in stock." });
    await user.click(screen.getByRole("button", { name: "Go to slide 3 of 3" }));

    expect(
      screen.getByRole("heading", { name: "On sale, in stock." })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Go to slide 3 of 3" })
    ).toHaveAttribute("aria-current", "true");
  });

  it("counts the catalog for its stats row", async () => {
    stubProducts();
    renderHero();

    await screen.findByRole("heading", { name: "Best sellers, in stock." });

    expect(screen.getByText("products in the catalog")).toBeInTheDocument();
    expect(screen.getByText("ready to ship")).toBeInTheDocument();
  });
});
