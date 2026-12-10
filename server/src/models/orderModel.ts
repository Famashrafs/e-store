import mongoose, { Schema, type HydratedDocument } from "mongoose";
import type {
  Order,
  OrderLine,
  OrderStatus,
  OrderTotals,
  ShippingAddress,
} from "../../../shared/order";

export interface OrderRecord {
  id: string;
  number?: string;
  userId: string | null;
  items: OrderLine[];
  totals: OrderTotals;
  status: OrderStatus;
  shippingAddress: ShippingAddress | null;
  createdAt: Date;
}

export interface OrderRepository {
  create(input: {
    userId: string | null;
    items: OrderLine[];
    totals: OrderTotals;
    shippingAddress: ShippingAddress;
  }): Promise<OrderRecord>;
  findById(id: string): Promise<OrderRecord | null>;
  findByUser(userId: string): Promise<OrderRecord[]>;
  /** Newest first, for the admin dashboard. */
  findAll(limit: number): Promise<OrderRecord[]>;
  /**
   * Moves an order to cancelled only if it was not cancelled already, and
   * returns null when it did not transition. That is what keeps a double
   * cancel from putting the same units back into stock twice.
   */
  cancelIfOpen(id: string): Promise<OrderRecord | null>;
}

interface OrderDoc {
  number?: string;
  userId: string | null;
  items: OrderLine[];
  totals: OrderTotals;
  status: OrderStatus;
  shippingAddress?: ShippingAddress | null;
}

const orderLineSchema = new Schema<OrderLine>(
  {
    productId: { type: Number, required: true },
    name: { type: String, required: true },
    image: { type: String, required: true },
    unitPrice: { type: Number, required: true },
    quantity: { type: Number, required: true },
    lineTotal: { type: Number, required: true },
  },
  { _id: false, versionKey: false }
);

const totalsSchema = new Schema<OrderTotals>(
  {
    subtotal: { type: Number, required: true },
    discount: { type: Number, required: true },
    tax: { type: Number, required: true },
    total: { type: Number, required: true },
  },
  { _id: false, versionKey: false }
);

const addressSchema = new Schema<ShippingAddress>(
  {
    fullName: { type: String, required: true },
    phone: { type: String, required: true },
    street: { type: String, required: true },
    city: { type: String, required: true },
    postalCode: { type: String, required: true },
    notes: { type: String, default: "" },
  },
  { _id: false, versionKey: false }
);

const orderSchema = new Schema<OrderDoc>(
  {
    // Short, quotable, and never reused: the customer sees this instead of the
    // database id.
    number: { type: String, default: null, index: true },
    userId: { type: String, default: null, index: true },
    items: { type: [orderLineSchema], required: true },
    totals: { type: totalsSchema, required: true },
    // Kept with the order: an address that changes later must not rewrite the
    // address an order was actually shipped to.
    shippingAddress: { type: addressSchema, default: null },
    status: {
      type: String,
      required: true,
      enum: ["pending", "paid", "cancelled"],
      default: "pending",
    },
  },
  { timestamps: true, versionKey: false }
);

export const OrderModel = mongoose.model<OrderDoc>("Order", orderSchema);

interface CounterDoc {
  _id: string;
  seq: number;
}

const counterSchema = new Schema<CounterDoc>(
  {
    _id: { type: String, required: true },
    seq: { type: Number, default: 0 },
  },
  { versionKey: false }
);

const CounterModel = mongoose.model<CounterDoc>("Counter", counterSchema);

/**
 * Orders are numbered 1001, 1002, ... The counter document is incremented in a
 * single atomic update, so two orders placed at the same moment cannot get the
 * same number.
 */
async function nextOrderNumber(): Promise<string> {
  const doc = await CounterModel.findOneAndUpdate(
    { _id: "order" },
    { $inc: { seq: 1 } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  ).exec();

  return String(1000 + (doc?.seq ?? 1));
}

type OrderDocument = HydratedDocument<OrderDoc> & { createdAt: Date };

function toRecord(doc: OrderDocument): OrderRecord {
  return {
    id: doc._id.toString(),
    number: doc.number ?? undefined,
    userId: doc.userId,
    items: doc.items.map((item) => ({
      productId: item.productId,
      name: item.name,
      image: item.image,
      unitPrice: item.unitPrice,
      quantity: item.quantity,
      lineTotal: item.lineTotal,
    })),
    totals: {
      subtotal: doc.totals.subtotal,
      discount: doc.totals.discount,
      tax: doc.totals.tax,
      total: doc.totals.total,
    },
    status: doc.status,
    shippingAddress: doc.shippingAddress
      ? {
          fullName: doc.shippingAddress.fullName,
          phone: doc.shippingAddress.phone,
          street: doc.shippingAddress.street,
          city: doc.shippingAddress.city,
          postalCode: doc.shippingAddress.postalCode,
          notes: doc.shippingAddress.notes ?? "",
        }
      : null,
    createdAt: doc.createdAt,
  };
}

export function toPublicOrder(record: OrderRecord): Order {
  return {
    id: record.id,
    number: record.number,
    items: record.items,
    totals: record.totals,
    status: record.status,
    shippingAddress: record.shippingAddress,
    createdAt: record.createdAt.toISOString(),
  };
}

export const orderRepository: OrderRepository = {
  async create({ userId, items, totals, shippingAddress }) {
    const doc = await OrderModel.create({
      number: await nextOrderNumber(),
      userId,
      items,
      totals,
      status: "pending",
      shippingAddress,
    });

    return toRecord(doc as OrderDocument);
  },

  async findById(id) {
    if (!mongoose.isValidObjectId(id)) {
      return null;
    }

    const doc = await OrderModel.findById(id).exec();

    return doc ? toRecord(doc as OrderDocument) : null;
  },

  async findByUser(userId) {
    const docs = await OrderModel.find({ userId }).sort({ createdAt: -1 }).exec();

    return docs.map((doc) => toRecord(doc as OrderDocument));
  },

  async findAll(limit) {
    const docs = await OrderModel.find()
      .sort({ createdAt: -1 })
      .limit(limit)
      .exec();

    return docs.map((doc) => toRecord(doc as OrderDocument));
  },

  async cancelIfOpen(id) {
    if (!mongoose.isValidObjectId(id)) {
      return null;
    }

    const doc = await OrderModel.findOneAndUpdate(
      { _id: id, status: { $ne: "cancelled" } },
      { $set: { status: "cancelled" } },
      { new: true }
    ).exec();

    return doc ? toRecord(doc as OrderDocument) : null;
  },
};
