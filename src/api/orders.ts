import type {
  CreateOrderResponse,
  Order,
  OrdersResponse,
  ShippingAddress,
} from "../types";
import { request } from "./http";

/** Only ids and quantities travel: the server prices every line itself. */
export interface CreateOrderPayload {
  items: Array<{ productId: number; quantity: number }>;
  /** Where it ships. Required by the API; the price is still computed there. */
  shippingAddress: ShippingAddress;
}

export const ordersApi = {
  create(payload: CreateOrderPayload): Promise<CreateOrderResponse> {
    return request<CreateOrderResponse>("/api/orders", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  list(): Promise<OrdersResponse> {
    return request<OrdersResponse>("/api/orders");
  },

  get(id: string): Promise<{ order: Order }> {
    return request<{ order: Order }>(
      `/api/orders/${encodeURIComponent(id)}`
    );
  },
};
