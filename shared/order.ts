export type OrderStatus = "pending" | "paid" | "cancelled";

/** Where the order is going. Stored with the order, not on the account. */
export interface ShippingAddress {
  fullName: string;
  phone: string;
  street: string;
  city: string;
  postalCode: string;
  /** Delivery notes for the courier, e.g. a floor or a landmark. */
  notes: string;
}

export interface OrderLine {
  productId: number;
  name: string;
  image: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface OrderTotals {
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
}

export interface Order {
  id: string;
  /**
   * Short human number, e.g. "1041". Assigned when the order is created and
   * shown to the customer instead of the database id. Missing on orders placed
   * before numbering existed; use orderNumber() to render one.
   */
  number?: string;
  items: OrderLine[];
  totals: OrderTotals;
  status: OrderStatus;
  /** Null on orders placed before the address was collected. */
  shippingAddress: ShippingAddress | null;
  createdAt: string;
}

export interface CreateOrderResponse {
  order: Order;
}

export interface OrdersResponse {
  orders: Order[];
}
