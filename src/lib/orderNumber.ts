import type { Order } from "../../shared/order";

/**
 * What the customer sees for an order: "1041" when the order has a number, and
 * a short tag from the id for orders placed before numbering existed. The
 * confirmation and the account page both use this, so they never disagree.
 */
export function orderNumber(order: Pick<Order, "id" | "number">): string {
  if (order.number) {
    return `#${order.number}`;
  }

  return `#${order.id.slice(-6).toUpperCase()}`;
}
