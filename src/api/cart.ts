import type { CartValidationResult } from "../types";
import { request } from "./http";

/** Only ids and quantities travel: the server reads the stock itself. */
export interface CartValidatePayload {
  items: Array<{ productId: number; quantity: number }>;
}

export const cartApi = {
  validate(payload: CartValidatePayload): Promise<CartValidationResult> {
    return request<CartValidationResult>("/api/cart/validate", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
};
