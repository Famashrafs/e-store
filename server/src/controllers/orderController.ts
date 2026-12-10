import type { Request, Response } from "express";
import {
  validateOrderItems,
  validateShippingAddress,
} from "../lib/validation";
import {
  createOrder,
  getOrderForUser,
  listOrdersForUser,
} from "../services/orderService";

export async function postOrder(req: Request, res: Response): Promise<void> {
  const result = validateOrderItems(req.body);

  if (!result.ok) {
    res.status(400).json({ error: "Validation failed", fields: result.fields });
    return;
  }

  // Guest checkout is allowed: without a session the order is stored with no
  // owner and only the created response identifies it.
  const address = validateShippingAddress(
    (req.body as { shippingAddress?: unknown } | undefined)?.shippingAddress
  );

  if (!address.ok) {
    // The fields are named from the address up, so a client can tell which
    // block of the form to point at.
    res.status(400).json({
      error: "Validation failed",
      fields: address.fields.map((field) => ({
        ...field,
        field: `shippingAddress.${field.field}`,
      })),
    });
    return;
  }

  const order = await createOrder(
    result.value,
    req.user?.id ?? null,
    address.value
  );

  res.status(201).json({ order });
}

export async function getOrders(req: Request, res: Response): Promise<void> {
  const user = req.user;

  if (!user) {
    res.status(401).json({ error: "You need to sign in" });
    return;
  }

  const orders = await listOrdersForUser(user.id);

  res.json({ orders });
}

export async function getOrderById(req: Request, res: Response): Promise<void> {
  const user = req.user;

  if (!user) {
    res.status(401).json({ error: "You need to sign in" });
    return;
  }

  const rawId = req.params.id;
  const orderId = typeof rawId === "string" ? rawId : "";

  const order = await getOrderForUser(orderId, user.id);

  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  res.json({ order });
}
