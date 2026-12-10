import type { OrderTotals } from "./order";

export const DISCOUNT_RATE = 0.2;
export const TAX_RATE = 0.1;

export interface PricedLine {
  unitPrice: number;
  quantity: number;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * The one place the money rules live. The API recalculates every order with
 * this, and the cart page shows the same numbers.
 */
export function calculateOrderTotals(lines: PricedLine[]): OrderTotals {
  const subtotal = round2(
    lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0)
  );
  const discount = round2(subtotal * DISCOUNT_RATE);
  // Tax is charged on what the customer actually pays for the goods, so it
  // follows the discount rather than the sticker subtotal.
  const taxable = round2(subtotal - discount);
  const tax = Math.floor(taxable * TAX_RATE);
  const total = round2(taxable + tax);

  return { subtotal, discount, tax, total };
}
