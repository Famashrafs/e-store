import type { FieldError } from "../../../shared/user";
import type { Order, OrderLine, ShippingAddress } from "../../../shared/order";
import { calculateOrderTotals } from "../../../shared/pricing";
import { HttpError } from "../lib/errors";
import type { OrderItemInput } from "../lib/validation";
import {
  orderRepository,
  toPublicOrder,
} from "../models/orderModel";
import { productRepository } from "../models/productModel";

/**
 * Builds an order from product ids and quantities only. Every price and total
 * is taken from the catalog, so a tampered client price has no effect.
 */
export async function createOrder(
  items: OrderItemInput[],
  userId: string | null,
  shippingAddress: ShippingAddress
): Promise<Order> {
  const lines: OrderLine[] = [];
  const fields: FieldError[] = [];

  for (const item of items) {
    const product = await productRepository.findById(item.productId);

    if (!product) {
      fields.push({
        field: "items",
        message: `Product ${item.productId} is not in the catalog`,
      });
      continue;
    }

    lines.push({
      productId: product.id,
      name: product.name,
      image: product.image,
      unitPrice: product.price,
      quantity: item.quantity,
      lineTotal: product.price * item.quantity,
    });
  }

  if (fields.length > 0) {
    throw new HttpError(400, { error: "Validation failed", fields });
  }

  const totals = calculateOrderTotals(
    lines.map((line) => ({
      unitPrice: line.unitPrice,
      quantity: line.quantity,
    }))
  );

  // Stock is taken before the order is written, one conditional update per
  // line, cheapest to reason about in the same order every time. If any line
  // cannot be satisfied, every line already taken is put back, so a partial
  // order never commits.
  const reserved: OrderLine[] = [];

  try {
    for (const line of [...lines].sort((a, b) => a.productId - b.productId)) {
      const taken = await productRepository.reserveStock(
        line.productId,
        line.quantity
      );

      if (!taken) {
        const current = await productRepository.findById(line.productId);

        throw new HttpError(409, {
          error: "Not enough stock",
          fields: [
            {
              field: "items",
              message:
                current && current.stock > 0
                  ? `Only ${current.stock} left of ${line.name}`
                  : `${line.name} is out of stock`,
            },
          ],
        });
      }

      reserved.push(line);
    }

    const record = await orderRepository.create({
      userId,
      items: lines,
      totals,
      shippingAddress,
    });

    return toPublicOrder(record);
  } catch (error) {
    await releaseReservedStock(reserved);
    throw error;
  }
}

async function releaseReservedStock(lines: OrderLine[]): Promise<void> {
  for (const line of lines) {
    await productRepository.releaseStock(line.productId, line.quantity);
  }
}

/**
 * The rule for cancellations: an order that is cancelled puts its units back
 * into stock.
 */
export async function cancelOrder(order: Order): Promise<void> {
  await releaseReservedStock(order.items);
}

/**
 * Cancels an order for the dashboard and restocks it exactly once. The status
 * change is a single conditional update, so two admins clicking cancel at the
 * same moment restock one order once, not twice.
 */
export async function cancelOrderById(orderId: string): Promise<Order | null> {
  const cancelled = await orderRepository.cancelIfOpen(orderId);

  if (!cancelled) {
    // Either it does not exist, or it was already cancelled.
    const existing = await orderRepository.findById(orderId);

    return existing ? toPublicOrder(existing) : null;
  }

  await releaseReservedStock(cancelled.items);

  return toPublicOrder(cancelled);
}

export async function listAllOrders(limit = 50): Promise<Order[]> {
  const records = await orderRepository.findAll(limit);

  return records.map(toPublicOrder);
}

export async function listOrdersForUser(userId: string): Promise<Order[]> {
  const records = await orderRepository.findByUser(userId);

  return records.map(toPublicOrder);
}

export async function getOrderForUser(
  orderId: string,
  userId: string
): Promise<Order | null> {
  const record = await orderRepository.findById(orderId);

  // Someone else's order looks exactly like a missing one.
  if (!record || record.userId !== userId) {
    return null;
  }

  return toPublicOrder(record);
}
