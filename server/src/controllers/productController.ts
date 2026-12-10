import type { Request, Response } from "express";
import { parseProductQuery } from "../lib/productQuery";
import { productRepository } from "../models/productModel";

export async function getProducts(req: Request, res: Response): Promise<void> {
  const parsed = parseProductQuery(req.query as Record<string, unknown>);

  if (!parsed.ok) {
    res.status(400).json({ error: "Invalid filter", fields: parsed.fields });
    return;
  }

  const products = await productRepository.search(parsed.value);

  res.json(products);
}

/** The values the shop page needs to build its filter controls. */
export async function getProductFacets(
  _req: Request,
  res: Response
): Promise<void> {
  const facets = await productRepository.facets();

  res.json(facets);
}

export async function getProductById(
  req: Request,
  res: Response
): Promise<void> {
  const rawId = req.params.id ?? "";
  const id = Number(rawId);

  if (!Number.isInteger(id)) {
    res.status(400).json({ error: "Product id must be an integer" });
    return;
  }

  const product = await productRepository.findById(id);

  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  res.json(product);
}
