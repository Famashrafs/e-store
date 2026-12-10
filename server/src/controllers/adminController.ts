import type { Request, Response } from "express";
import { validateProduct, validateStockUpdate } from "../lib/validation";
import {
  productRepository,
  type NewProductInput,
} from "../models/productModel";
import {
  deleteImageIfUnreferenced,
  sweepUnreferencedImages,
} from "../services/imageService";
import { cancelOrderById, listAllOrders } from "../services/orderService";

/** GET /api/admin/products - the catalog with live stock, for the dashboard. */
export async function getAdminProducts(
  _req: Request,
  res: Response
): Promise<void> {
  // Opening the dashboard is another chance to clear abandoned uploads.
  await sweepUnreferencedImages();
  res.json(await productRepository.findAll());
}

/** PATCH /api/admin/products/:id/stock - set a product's stock to a number. */
export async function patchProductStock(
  req: Request,
  res: Response
): Promise<void> {
  const id = Number(req.params.id ?? "");

  if (!Number.isInteger(id)) {
    res.status(400).json({ error: "Product id must be an integer" });
    return;
  }

  const result = validateStockUpdate(req.body);

  if (!result.ok) {
    res.status(400).json({ error: "Validation failed", fields: result.fields });
    return;
  }

  const product = await productRepository.setStock(id, result.value.stock);

  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  res.json(product);
}

/** DELETE /api/admin/uploads/:id - drops a stored picture nothing uses. */
export async function deleteUpload(
  req: Request,
  res: Response
): Promise<void> {
  const outcome = await deleteImageIfUnreferenced(String(req.params.id ?? ""));

  if (outcome === "missing") {
    res.status(404).json({ error: "Image not found" });
    return;
  }

  if (outcome === "referenced") {
    res.status(409).json({ error: "That picture is still used by a product" });
    return;
  }

  res.json({ deleted: true });
}

/**
 * GET /api/admin/uploads/sweep - clears uploaded pictures no product points
 * at. Reachable by an admin session, or by a scheduler that carries the
 * x-vercel-cron header, which is how the daily cron job calls it.
 */
export async function sweepUploads(req: Request, res: Response): Promise<void> {
  if (!req.user && !req.get("x-vercel-cron")) {
    res.status(401).json({ error: "Sign in as an admin" });
    return;
  }

  res.json({ deleted: await sweepUnreferencedImages() });
}

/** GET /api/admin/orders - the newest orders, newest first. */
export async function getAdminOrders(
  _req: Request,
  res: Response
): Promise<void> {
  res.json({ orders: await listAllOrders(100) });
}

/** POST /api/admin/orders/:id/cancel - cancels the order and restocks it. */
export async function postCancelOrder(
  req: Request,
  res: Response
): Promise<void> {
  const order = await cancelOrderById(String(req.params.id ?? ""));

  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  res.json({ order });
}

/** POST /api/admin/products - adds a product to the catalogue. */
export async function postProduct(req: Request, res: Response): Promise<void> {
  const result = validateProduct(req.body, { partial: false });

  if (!result.ok) {
    res.status(400).json({ error: "Validation failed", fields: result.fields });
    return;
  }

  const product = await productRepository.create(result.value as NewProductInput);

  // A picture dropped while adding the product is no longer referenced.
  await sweepUnreferencedImages();

  res.status(201).json(product);
}

/** PATCH /api/admin/products/:id - edits the fields the form sent. */
export async function patchProduct(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id ?? "");

  if (!Number.isInteger(id)) {
    res.status(400).json({ error: "Product id must be an integer" });
    return;
  }

  const result = validateProduct(req.body, { partial: true });

  if (!result.ok) {
    res.status(400).json({ error: "Validation failed", fields: result.fields });
    return;
  }

  const product = await productRepository.update(id, result.value);

  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  // Pictures taken out of the gallery lose their last reference here.
  await sweepUnreferencedImages();

  res.json(product);
}
