// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import request from "supertest";
import app from "../app";
import { products } from "../data/products";
import { OrderModel } from "../models/orderModel";
import { ProductModel } from "../models/productModel";
import { SessionModel } from "../models/sessionModel";
import { UserModel } from "../models/userModel";
import { createOrder, cancelOrder } from "../services/orderService";

// Every order carries the address it ships to.
const SHIPPING = {
  fullName: "Fam Ashraf",
  phone: "+20 100 145 9720",
  street: "24 Sharia El-Geish",
  city: "Assiut",
  postalCode: "71515",
  notes: "",
};

function withAddress<T extends object>(
  body: T
): T & { shippingAddress: typeof SHIPPING } {
  return { shippingAddress: SHIPPING, ...body };
}


let mongod: MongoMemoryServer;

const PLENTY = 1; // stock 12
const SCARCE = 13; // stock 3
const ALMOST_GONE = 23; // stock 2
const SOLD_OUT = 4; // stock 0

async function stockOf(id: number): Promise<number | undefined> {
  const product = await ProductModel.findOne({ id }).lean().exec();

  return product?.stock;
}

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri("e-store-stock-test"));
  await UserModel.syncIndexes();
}, 120000);

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

beforeEach(async () => {
  await ProductModel.deleteMany({});
  await ProductModel.insertMany(products);
  await OrderModel.deleteMany({});
  await UserModel.deleteMany({});
  await SessionModel.deleteMany({});
});

describe("POST /api/orders and stock", () => {
  it("takes the ordered units out of stock", async () => {
    const response = await request(app)
      .post("/api/orders")
      .send(withAddress({
        items: [
          { productId: PLENTY, quantity: 2 },
          { productId: SCARCE, quantity: 3 },
        ],
      }));

    expect(response.status).toBe(201);
    expect(await stockOf(PLENTY)).toBe(10);
    expect(await stockOf(SCARCE)).toBe(0);
  });

  it("rejects an order for more than is left and names the line", async () => {
    const response = await request(app)
      .post("/api/orders")
      .send(withAddress({ items: [{ productId: ALMOST_GONE, quantity: 3 }] }));

    expect(response.status).toBe(409);
    expect(response.body.error).toBe("Not enough stock");
    expect(response.body.fields[0].message).toContain("White Couch");
    expect(response.body.fields[0].message).toContain("Only 2 left");
    expect(await stockOf(ALMOST_GONE)).toBe(2);
    expect(await OrderModel.countDocuments()).toBe(0);
  });

  it("says out of stock when there is nothing left", async () => {
    const response = await request(app)
      .post("/api/orders")
      .send(withAddress({ items: [{ productId: SOLD_OUT, quantity: 1 }] }));

    expect(response.status).toBe(409);
    expect(response.body.fields[0].message).toContain("out of stock");
    expect(await OrderModel.countDocuments()).toBe(0);
  });

  it("puts back the lines it already took when a later line fails", async () => {
    const before = await stockOf(SCARCE);

    const response = await request(app)
      .post("/api/orders")
      .send(withAddress({
        items: [
          // Taken first: lower product id reserves first.
          { productId: SCARCE, quantity: 2 },
          { productId: ALMOST_GONE, quantity: 5 },
        ],
      }));

    expect(response.status).toBe(409);
    expect(await stockOf(SCARCE)).toBe(before);
    expect(await stockOf(ALMOST_GONE)).toBe(2);
    expect(await OrderModel.countDocuments()).toBe(0);
  });

  it("lets only one of two buyers have the last unit", async () => {
    await ProductModel.updateOne({ id: SCARCE }, { stock: 1 }).exec();

    const order = { items: [{ productId: SCARCE, quantity: 1 }] };
    const [first, second] = await Promise.all([
      request(app).post("/api/orders").send(withAddress(order)),
      request(app).post("/api/orders").send(withAddress(order)),
    ]);

    const statuses = [first.status, second.status].sort((a, b) => a - b);

    expect(statuses).toEqual([201, 409]);
    expect(await stockOf(SCARCE)).toBe(0);
    expect(await OrderModel.countDocuments()).toBe(1);
  });

  it("never takes more than the client asked for", async () => {
    await request(app)
      .post("/api/orders")
      .send(withAddress({ items: [{ productId: PLENTY, quantity: 1 }] }));

    expect(await stockOf(PLENTY)).toBe(11);
  });
});

describe("cancelling an order", () => {
  it("puts the ordered units back into stock", async () => {
    const order = await createOrder(
      [{ productId: SCARCE, quantity: 2 }],
      null,
      SHIPPING
    );

    expect(await stockOf(SCARCE)).toBe(1);

    await cancelOrder(order);

    expect(await stockOf(SCARCE)).toBe(3);
  });
});
