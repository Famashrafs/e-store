/**
 * Live stock check for the lines in a cart. The client sends only ids and
 * quantities, exactly like the order endpoint, and the server answers from the
 * catalog it is about to sell from.
 */
export interface CartLineInput {
  productId: number;
  quantity: number;
}

export type CartLineStatus =
  | "ok"
  | "insufficient"
  | "out-of-stock"
  | "unknown-product";

export interface CartLineAvailability {
  productId: number;
  /** The catalog name, so the client can say which line is short. */
  name: string | null;
  requested: number;
  /** Units in stock right now, never what the client claimed. */
  available: number;
  status: CartLineStatus;
  ok: boolean;
}

export interface CartValidationResult {
  ok: boolean;
  lines: CartLineAvailability[];
}

/** The short reason to show next to a line, without the product name. */
export function cartLineReason(line: CartLineAvailability): string {
  switch (line.status) {
    case "unknown-product":
      return "This product is no longer available";
    case "out-of-stock":
      return "Out of stock";
    case "insufficient":
      return `Only ${line.available} left`;
    default:
      return "";
  }
}
