import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import BrandStrip from "./BrandStrip";
import { makeProduct } from "../test/fixtures";

function renderStrip(brands: string[]) {
  const products = brands.map((brand, index) =>
    makeProduct({ id: index + 1, brand })
  );

  return render(
    <MemoryRouter>
      <BrandStrip products={products} />
    </MemoryRouter>
  );
}

describe("BrandStrip", () => {
  it("lists the brands the catalogue carries, once each, sorted", () => {
    renderStrip(["Stride", "Aster & Co", "Stride", "Nike"]);

    const links = screen.getAllByRole("link");

    expect(links.map((link) => link.textContent)).toEqual([
      "Aster & Co",
      "Nike",
      "Stride",
    ]);
  });

  it("links each brand to the shop filtered by that brand", () => {
    renderStrip(["Aster & Co"]);

    expect(screen.getByRole("link")).toHaveAttribute(
      "href",
      "/shop?brand=Aster%20%26%20Co"
    );
  });

  it("renders nothing when there are no products to name", () => {
    const { container } = render(
      <MemoryRouter>
        <BrandStrip products={[]} />
      </MemoryRouter>
    );

    expect(container).toBeEmptyDOMElement();
  });
});
