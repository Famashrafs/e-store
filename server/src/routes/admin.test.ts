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

const ADMIN = {
  email: "admin@example.com",
  password: "correct horse battery",
  name: "Admin",
};

const CUSTOMER = {
  email: "shopper@example.com",
  password: "correct horse battery",
  name: "Shopper",
};

const PLENTY = 1; // stock 12 in the catalog

async function signUp(credentials: typeof ADMIN) {
  const agent = request.agent(app);
  const response = await agent.post("/api/auth/signup").send(withAddress(credentials));

  expect(response.status).toBe(201);

  return agent;
}

async function signInAsAdmin() {
  const agent = await signUp(ADMIN);

  // The session is read fresh on every request, so the role change applies at once.
  await UserModel.updateOne(
    { email: ADMIN.email },
    { $set: { role: "admin" } }
  ).exec();

  return agent;
}

async function stockOf(productId: number): Promise<number | undefined> {
  const doc = await ProductModel.findOne({ id: productId }).lean().exec();

  return doc?.stock;
}

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri("e-store-admin-test"));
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

describe("GET /api/admin/products", () => {
  it("refuses a request with no session", async () => {
    const response = await request(app).get("/api/admin/products");

    expect(response.status).toBe(401);
  });

  it("refuses a signed-in customer", async () => {
    const agent = await signUp(CUSTOMER);
    const response = await agent.get("/api/admin/products");

    expect(response.status).toBe(403);
    expect(response.body).toEqual({ error: "This account is not an admin" });
  });

  it("lists the catalog with live stock for an admin", async () => {
    const agent = await signInAsAdmin();
    const response = await agent.get("/api/admin/products");

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(products.length);
    expect(response.body[0]).toMatchObject({ id: expect.any(Number), stock: expect.any(Number) });
  });
});

describe("PATCH /api/admin/products/:id/stock", () => {
  it("sets the stock and answers with the updated product", async () => {
    const agent = await signInAsAdmin();
    const response = await agent
      .patch(`/api/admin/products/${PLENTY}/stock`)
      .send(withAddress({ stock: 40 }));

    expect(response.status).toBe(200);
    expect(response.body.stock).toBe(40);
    expect(await stockOf(PLENTY)).toBe(40);
  });

  it("accepts a number typed as a string", async () => {
    const agent = await signInAsAdmin();
    const response = await agent
      .patch(`/api/admin/products/${PLENTY}/stock`)
      .send(withAddress({ stock: "7" }));

    expect(response.status).toBe(200);
    expect(await stockOf(PLENTY)).toBe(7);
  });

  it("refuses a negative or fractional stock", async () => {
    const agent = await signInAsAdmin();

    const negative = await agent
      .patch(`/api/admin/products/${PLENTY}/stock`)
      .send(withAddress({ stock: -1 }));
    const fractional = await agent
      .patch(`/api/admin/products/${PLENTY}/stock`)
      .send(withAddress({ stock: 2.5 }));

    expect(negative.status).toBe(400);
    expect(negative.body.fields).toEqual([
      { field: "stock", message: "Stock cannot be negative" },
    ]);
    expect(fractional.status).toBe(400);
    expect(fractional.body.fields).toEqual([
      { field: "stock", message: "Stock must be a whole number" },
    ]);
    expect(await stockOf(PLENTY)).toBe(products[0]?.stock);
  });

  it("answers 404 for a product that is not in the catalog", async () => {
    const agent = await signInAsAdmin();
    const response = await agent
      .patch("/api/admin/products/9999/stock")
      .send(withAddress({ stock: 5 }));

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: "Product not found" });
  });

  it("refuses a customer", async () => {
    const agent = await signUp(CUSTOMER);
    const response = await agent
      .patch(`/api/admin/products/${PLENTY}/stock`)
      .send(withAddress({ stock: 40 }));

    expect(response.status).toBe(403);
    expect(await stockOf(PLENTY)).toBe(products[0]?.stock);
  });
});

describe("GET /api/admin/orders", () => {
  it("lists the newest orders first", async () => {
    const agent = await signInAsAdmin();
    await request(app)
      .post("/api/orders")
      .send(withAddress({ items: [{ productId: PLENTY, quantity: 1 }] }));

    const response = await agent.get("/api/admin/orders");

    expect(response.status).toBe(200);
    expect(response.body.orders).toHaveLength(1);
    expect(response.body.orders[0].status).toBe("pending");
  });
});

describe("POST /api/admin/orders/:id/cancel", () => {
  it("cancels the order and puts its units back into stock", async () => {
    const agent = await signInAsAdmin();
    const created = await request(app)
      .post("/api/orders")
      .send(withAddress({ items: [{ productId: PLENTY, quantity: 2 }] }));

    const before = await stockOf(PLENTY);
    expect(before).toBe((products[0]?.stock ?? 0) - 2);

    const response = await agent.post(
      `/api/admin/orders/${created.body.order.id}/cancel`
    );

    expect(response.status).toBe(200);
    expect(response.body.order.status).toBe("cancelled");
    expect(await stockOf(PLENTY)).toBe(products[0]?.stock);
  });

  it("restocks once when the same order is cancelled twice", async () => {
    const agent = await signInAsAdmin();
    const created = await request(app)
      .post("/api/orders")
      .send(withAddress({ items: [{ productId: PLENTY, quantity: 3 }] }));

    const url = `/api/admin/orders/${created.body.order.id}/cancel`;

    await agent.post(url);
    const second = await agent.post(url);

    expect(second.status).toBe(200);
    expect(second.body.order.status).toBe("cancelled");
    expect(await stockOf(PLENTY)).toBe(products[0]?.stock);
  });

  it("answers 404 for an order that does not exist", async () => {
    const agent = await signInAsAdmin();
    const response = await agent.post(
      "/api/admin/orders/64b7f1c2f1a2b3c4d5e6f7a8/cancel"
    );

    expect(response.status).toBe(404);
  });
});
