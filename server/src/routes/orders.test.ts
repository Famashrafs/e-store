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

const CHEAP = products[0]!; // 200
const SECOND = products[1]!; // 100

const CART = [
  { productId: CHEAP.id, quantity: 2 },
  { productId: SECOND.id, quantity: 1 },
];

// 2 * 200 + 1 * 100 = 500 subtotal, 20% off = 100, 10% tax on 400 = 40,
// total 440. The tax follows the discount.
const EXPECTED_TOTALS = { subtotal: 500, discount: 100, tax: 40, total: 440 };

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri("e-store-orders-test"));
  await UserModel.syncIndexes();
}, 120000);

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

beforeEach(async () => {
  // Orders take stock, so every test starts from the seeded numbers again.
  await ProductModel.deleteMany({});
  await ProductModel.insertMany(products);
  await OrderModel.deleteMany({});
  await UserModel.deleteMany({});
  await SessionModel.deleteMany({});
});

async function signedInAgent(email: string) {
  const agent = request.agent(app);
  await agent
    .post("/api/auth/signup")
    .send(withAddress({ email, password: "correct-horse-battery", name: "Fam Ashraf" }));

  return agent;
}

describe("POST /api/orders", () => {
  it("creates an order with prices taken from the catalog", async () => {
    const response = await request(app).post("/api/orders").send(withAddress({ items: CART }));

    expect(response.status).toBe(201);
    expect(response.body.order).toMatchObject({
      id: expect.any(String),
      status: "pending",
      totals: EXPECTED_TOTALS,
      createdAt: expect.any(String),
    });
    expect(response.body.order.items).toEqual([
      {
        productId: CHEAP.id,
        name: CHEAP.name,
        image: CHEAP.image,
        unitPrice: 200,
        quantity: 2,
        lineTotal: 400,
      },
      {
        productId: SECOND.id,
        name: SECOND.name,
        image: SECOND.image,
        unitPrice: 100,
        quantity: 1,
        lineTotal: 100,
      },
    ]);
  });

  it("ignores any price or total the client sends", async () => {
    const tampered = {
      items: [
        { productId: CHEAP.id, quantity: 2, unitPrice: 1, price: 1, lineTotal: 2 },
        { productId: SECOND.id, quantity: 1, unitPrice: 0.01, price: 0.01 },
      ],
      totals: { subtotal: 2.01, discount: 0, tax: 0, total: 2.01 },
      total: 2.01,
      status: "paid",
    };

    const response = await request(app).post("/api/orders").send(withAddress(tampered));

    expect(response.status).toBe(201);
    expect(response.body.order.totals).toEqual(EXPECTED_TOTALS);
    expect(response.body.order.items[0].unitPrice).toBe(200);
    expect(response.body.order.status).toBe("pending");
  });

  it("stores the address it ships to and returns it with the order", async () => {
    const response = await request(app)
      .post("/api/orders")
      .send(withAddress({ items: CART }));

    expect(response.status).toBe(201);
    expect(response.body.order.shippingAddress).toEqual(SHIPPING);

    const stored = await OrderModel.findById(response.body.order.id);
    expect(stored?.shippingAddress).toMatchObject(SHIPPING);
  });

  it("rejects an order with no address", async () => {
    const response = await request(app).post("/api/orders").send({ items: CART });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Validation failed");
    expect(
      (response.body.fields as Array<{ field: string }>).map(
        (field) => field.field
      )
    ).toEqual(expect.arrayContaining(["shippingAddress.fullName", "shippingAddress.street"]));
  });

  it("names the field that is wrong in the address", async () => {
    const response = await request(app)
      .post("/api/orders")
      .send(
        withAddress({
          items: CART,
          shippingAddress: { ...SHIPPING, postalCode: "!" },
        })
      );

    expect(response.status).toBe(400);
    expect(
      (response.body.fields as Array<{ field: string }>).map(
        (field) => field.field
      )
    ).toContain("shippingAddress.postalCode");
  });

  it("rejects an empty cart", async () => {
    const response = await request(app).post("/api/orders").send(withAddress({ items: [] }));

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: "Validation failed",
      fields: [{ field: "items", message: "Your cart is empty" }],
    });
  });

  it("rejects a missing items array", async () => {
    const response = await request(app).post("/api/orders").send(withAddress({}));

    expect(response.status).toBe(400);
    expect(response.body.fields[0].field).toBe("items");
  });

  it.each([
    ["zero", 0],
    ["negative", -2],
    ["fractional", 1.5],
    ["not a number", "two"],
  ])("rejects a %s quantity", async (_label, quantity) => {
    const response = await request(app)
      .post("/api/orders")
      .send(withAddress({ items: [{ productId: CHEAP.id, quantity }] }));

    expect(response.status).toBe(400);
    expect(response.body.fields[0].field).toBe("items.0.quantity");
  });

  it("rejects a product that is not in the catalog", async () => {
    const response = await request(app)
      .post("/api/orders")
      .send(withAddress({ items: [{ productId: 9999, quantity: 1 }] }));

    expect(response.status).toBe(400);
    expect(response.body.fields).toEqual([
      { field: "items", message: "Product 9999 is not in the catalog" },
    ]);
    expect(await OrderModel.countDocuments()).toBe(0);
  });

  it("rejects the same product twice", async () => {
    const response = await request(app)
      .post("/api/orders")
      .send(withAddress({
        items: [
          { productId: CHEAP.id, quantity: 1 },
          { productId: CHEAP.id, quantity: 2 },
        ],
      }));

    expect(response.status).toBe(400);
    expect(response.body.fields[0].field).toBe("items.1.productId");
  });

  it("attaches the order to the signed-in user", async () => {
    const agent = await signedInAgent("buyer@example.com");
    const response = await agent.post("/api/orders").send(withAddress({ items: CART }));

    expect(response.status).toBe(201);

    const stored = await OrderModel.findById(response.body.order.id);
    const user = await UserModel.findOne({ email: "buyer@example.com" });
    expect(stored?.userId).toBe(user?._id.toString());
  });

  it("keeps guest checkout working with an order that has no owner", async () => {
    const response = await request(app).post("/api/orders").send(withAddress({ items: CART }));

    expect(response.status).toBe(201);

    const stored = await OrderModel.findById(response.body.order.id);
    expect(stored?.userId).toBeNull();
  });
});

describe("GET /api/orders", () => {
  it("requires a session", async () => {
    const response = await request(app).get("/api/orders");

    expect(response.status).toBe(401);
  });

  it("returns only the caller's orders, newest first", async () => {
    const fam = await signedInAgent("fam@example.com");
    const other = await signedInAgent("other@example.com");

    await fam.post("/api/orders").send(withAddress({ items: CART }));
    await fam
      .post("/api/orders")
      .send(withAddress({ items: [{ productId: SECOND.id, quantity: 1 }] }));
    await other.post("/api/orders").send(withAddress({ items: CART }));

    const response = await fam.get("/api/orders");

    expect(response.status).toBe(200);
    expect(response.body.orders).toHaveLength(2);
    expect(response.body.orders[0].totals.total).toBe(88); // 100 - 20 + 8
    expect(response.body.orders[1].totals).toEqual(EXPECTED_TOTALS);
  });

  it("never lists a guest order", async () => {
    const agent = await signedInAgent("fam@example.com");
    await request(app).post("/api/orders").send(withAddress({ items: CART }));

    const response = await agent.get("/api/orders");

    expect(response.body.orders).toEqual([]);
  });
});

describe("GET /api/orders/:id", () => {
  it("returns an order to its owner", async () => {
    const agent = await signedInAgent("fam@example.com");
    const created = await agent.post("/api/orders").send(withAddress({ items: CART }));

    const response = await agent.get(`/api/orders/${created.body.order.id}`);

    expect(response.status).toBe(200);
    expect(response.body.order.id).toBe(created.body.order.id);
    expect(response.body.order.totals).toEqual(EXPECTED_TOTALS);
  });

  it("hides someone else's order behind a 404", async () => {
    const fam = await signedInAgent("fam@example.com");
    const other = await signedInAgent("other@example.com");
    const created = await fam.post("/api/orders").send(withAddress({ items: CART }));

    const response = await other.get(`/api/orders/${created.body.order.id}`);

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: "Order not found" });
  });

  it("requires a session", async () => {
    const created = await request(app).post("/api/orders").send(withAddress({ items: CART }));

    const response = await request(app).get(
      `/api/orders/${created.body.order.id}`
    );

    expect(response.status).toBe(401);
  });

  it("answers 404 for an id that is not a Mongo id", async () => {
    const agent = await signedInAgent("fam@example.com");

    const response = await agent.get("/api/orders/not-an-id");

    expect(response.status).toBe(404);
  });
});
