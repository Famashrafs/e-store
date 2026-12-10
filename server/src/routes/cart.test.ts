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

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri("e-store-cart-test"));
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

describe("POST /api/cart/validate", () => {
  it("answers with the live stock for each line", async () => {
    const response = await request(app)
      .post("/api/cart/validate")
      .send(withAddress({
        items: [
          { productId: PLENTY, quantity: 2 },
          { productId: SCARCE, quantity: 3 },
        ],
      }));

    expect(response.status).toBe(200);
    expect(response.body.ok).toBe(true);
    expect(response.body.lines).toEqual([
      {
        productId: PLENTY,
        name: expect.any(String),
        requested: 2,
        available: 12,
        status: "ok",
        ok: true,
      },
      {
        productId: SCARCE,
        name: expect.any(String),
        requested: 3,
        available: 3,
        status: "ok",
        ok: true,
      },
    ]);
  });

  it("flags the line that asks for more than is left", async () => {
    const response = await request(app)
      .post("/api/cart/validate")
      .send(withAddress({ items: [{ productId: ALMOST_GONE, quantity: 5 }] }));

    expect(response.status).toBe(200);
    expect(response.body.ok).toBe(false);
    expect(response.body.lines[0]).toMatchObject({
      productId: ALMOST_GONE,
      name: "White Couch",
      requested: 5,
      available: 2,
      status: "insufficient",
      ok: false,
    });
  });

  it("flags a sold-out product", async () => {
    const response = await request(app)
      .post("/api/cart/validate")
      .send(withAddress({ items: [{ productId: SOLD_OUT, quantity: 1 }] }));

    expect(response.body.lines[0]).toMatchObject({
      available: 0,
      status: "out-of-stock",
      ok: false,
    });
  });

  it("flags a product that no longer exists", async () => {
    const response = await request(app)
      .post("/api/cart/validate")
      .send(withAddress({ items: [{ productId: 9999, quantity: 1 }] }));

    expect(response.status).toBe(200);
    expect(response.body.ok).toBe(false);
    expect(response.body.lines[0]).toMatchObject({
      productId: 9999,
      name: null,
      available: 0,
      status: "unknown-product",
      ok: false,
    });
  });

  it("reads stock without taking any", async () => {
    await request(app)
      .post("/api/cart/validate")
      .send(withAddress({ items: [{ productId: PLENTY, quantity: 12 }] }));

    const product = await ProductModel.findOne({ id: PLENTY }).lean().exec();

    expect(product?.stock).toBe(12);
    expect(await OrderModel.countDocuments()).toBe(0);
  });

  it("sees stock that an order has already taken", async () => {
    // The cart was filled while 12 were in stock; an order then took 10.
    const order = await request(app)
      .post("/api/orders")
      .send(withAddress({ items: [{ productId: PLENTY, quantity: 10 }] }));
    expect(order.status).toBe(201);

    const response = await request(app)
      .post("/api/cart/validate")
      .send(withAddress({ items: [{ productId: PLENTY, quantity: 3 }] }));

    expect(response.body.ok).toBe(false);
    expect(response.body.lines[0]).toMatchObject({
      available: 2,
      status: "insufficient",
      ok: false,
    });
  });

  it("refuses a malformed cart with field errors", async () => {
    const response = await request(app)
      .post("/api/cart/validate")
      .send(withAddress({ items: [{ productId: PLENTY, quantity: 0 }] }));

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Validation failed");
    expect(response.body.fields[0].field).toBe("items.0.quantity");
  });

  it("refuses an empty cart", async () => {
    const response = await request(app)
      .post("/api/cart/validate")
      .send(withAddress({ items: [] }));

    expect(response.status).toBe(400);
    expect(response.body.fields[0].message).toBe("Your cart is empty");
  });
});
