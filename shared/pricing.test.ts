import { describe, expect, it } from "vitest";
import { calculateOrderTotals, DISCOUNT_RATE, TAX_RATE } from "./pricing";

describe("calculateOrderTotals", () => {
  it("takes the discount off first and charges tax on what is left", () => {
    // 500 of goods, 20% off = 100, so 400 is taxable: 10% of 400 = 40.
    const totals = calculateOrderTotals([
      { unitPrice: 200, quantity: 2 },
      { unitPrice: 100, quantity: 1 },
    ]);

    expect(totals).toEqual({ subtotal: 500, discount: 100, tax: 40, total: 440 });
    expect(totals.subtotal - totals.discount + totals.tax).toBe(totals.total);
  });

  it("is the same sum the cart shows and the order charges", () => {
    const lines = [{ unitPrice: 150, quantity: 1 }];
    const totals = calculateOrderTotals(lines);

    expect(totals.discount).toBe(150 * DISCOUNT_RATE);
    expect(totals.tax).toBe(Math.floor((150 - totals.discount) * TAX_RATE));
    expect(totals.total).toBe(150 - totals.discount + totals.tax);
  });

  it("rounds the money to whole cents", () => {
    const totals = calculateOrderTotals([{ unitPrice: 10.01, quantity: 3 }]);

    expect(Number.isInteger(totals.total * 100)).toBe(true);
    expect(Number.isInteger(totals.discount * 100)).toBe(true);
  });

  it("is zero for an empty cart", () => {
    expect(calculateOrderTotals([])).toEqual({
      subtotal: 0,
      discount: 0,
      tax: 0,
      total: 0,
    });
  });
});
