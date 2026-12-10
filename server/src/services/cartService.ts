import type {
  CartLineAvailability,
  CartValidationResult,
} from "../../../shared/cart";
import type { OrderItemInput } from "../lib/validation";
import { productRepository } from "../models/productModel";

/**
 * Answers what the cart page, the checkout page and add-to-cart all need:
 * for each line, how many units are in stock right now. It reads only the
 * products in the cart and never writes, so it is cheap enough to call on
 * every focus. The order endpoint still reserves stock atomically, because a
 * check like this one can always go stale between the answer and the submit.
 */
export async function validateCartLines(
  items: OrderItemInput[]
): Promise<CartValidationResult> {
  const products = await productRepository.findByIds(
    items.map((item) => item.productId)
  );
  const byId = new Map(products.map((product) => [product.id, product]));

  const lines: CartLineAvailability[] = items.map((item) => {
    const product = byId.get(item.productId);

    if (!product) {
      return {
        productId: item.productId,
        name: null,
        requested: item.quantity,
        available: 0,
        status: "unknown-product",
        ok: false,
      };
    }

    const available = Math.max(0, product.stock);
    const status =
      available === 0
        ? "out-of-stock"
        : available < item.quantity
          ? "insufficient"
          : "ok";

    return {
      productId: item.productId,
      name: product.name,
      requested: item.quantity,
      available,
      status,
      ok: status === "ok",
    };
  });

  return { ok: lines.every((line) => line.ok), lines };
}
