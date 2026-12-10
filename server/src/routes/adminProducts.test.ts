// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import request from "supertest";
import app from "../app";
import { products } from "../data/products";
import { ProductModel } from "../models/productModel";
import { SessionModel } from "../models/sessionModel";
import { UserModel } from "../models/userModel";

let mongod: MongoMemoryServer;

const ADMIN = {
  email: "catalog-admin@example.com",
  password: "correct horse battery",
  name: "Catalog Admin",
};

const CUSTOMER = {
  email: "catalog-shopper@example.com",
  password: "correct horse battery",
  name: "Catalog Shopper",
};

const NEW_PRODUCT = {
  name: "Wool Overcoat",
  brand: "Northline",
  category: "new",
  price: 240,
  stock: 6,
  image: "https://images.example.com/coat.jpg",
  description: "A long wool coat with a straight cut.",
};

async function signUp(credentials: typeof ADMIN) {
  const agent = request.agent(app);
  const response = await agent.post("/api/auth/signup").send(credentials);

  expect(response.status).toBe(201);

  return agent;
}

async function signInAsAdmin() {
  const agent = await signUp(ADMIN);

  await UserModel.updateOne(
    { email: ADMIN.email },
    { $set: { role: "admin" } }
  ).exec();

  return agent;
}

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri("e-store-admin-products-test"));
  await UserModel.syncIndexes();
  await ProductModel.syncIndexes();
}, 120000);

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

beforeEach(async () => {
  await UserModel.deleteMany({});
  await SessionModel.deleteMany({});
  await ProductModel.deleteMany({});
  await ProductModel.insertMany(products.slice(0, 3));
});

describe("POST /api/admin/products", () => {
  it("adds a product with the next id and an empty rating", async () => {
    const agent = await signInAsAdmin();
    const response = await agent.post("/api/admin/products").send(NEW_PRODUCT);

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      id: 4,
      name: "Wool Overcoat",
      brand: "Northline",
      category: "new",
      price: 240,
      stock: 6,
      rating: 0,
      ratingCount: "0",
      images: ["https://images.example.com/coat.jpg"],
      compareAtPrice: null,
    });

    const stored = await ProductModel.findOne({ id: 4 }).lean().exec();
    expect(stored?.name).toBe("Wool Overcoat");
  });

  it("rejects a product with no price, no category or a bad image", async () => {
    const agent = await signInAsAdmin();
    const response = await agent.post("/api/admin/products").send({
      name: "No price",
      brand: "Noor",
      category: "cheap",
      price: 0,
      stock: -2,
      image: "javascript:alert(1)",
    });

    expect(response.status).toBe(400);
    const fields = (response.body.fields as { field: string }[]).map(
      (entry) => entry.field
    );

    expect(fields).toContain("price");
    expect(fields).toContain("category");
    expect(fields).toContain("stock");
    expect(fields).toContain("image");
  });

  it("refuses a customer and an anonymous caller", async () => {
    const customer = await signUp(CUSTOMER);
    const asCustomer = await customer
      .post("/api/admin/products")
      .send(NEW_PRODUCT);
    const anonymous = await request(app)
      .post("/api/admin/products")
      .send(NEW_PRODUCT);

    expect(asCustomer.status).toBe(403);
    expect(anonymous.status).toBe(401);
  });
});

describe("PATCH /api/admin/products/:id", () => {
  it("edits only the fields it is given", async () => {
    const agent = await signInAsAdmin();
    const before = products[0]!;

    const response = await agent
      .patch(`/api/admin/products/${before.id}`)
      .send({ name: "Renamed jacket", price: 199.5 });

    expect(response.status).toBe(200);
    expect(response.body.name).toBe("Renamed jacket");
    expect(response.body.price).toBe(199.5);
    // Untouched fields keep their values.
    expect(response.body.brand).toBe(before.brand);
    expect(response.body.stock).toBe(before.stock);
    expect(response.body.category).toBe(before.category);
  });

  it("replaces the gallery when the main image changes", async () => {
    const agent = await signInAsAdmin();
    const response = await agent
      .patch(`/api/admin/products/${products[0]!.id}`)
      .send({ image: "https://images.example.com/new.jpg" });

    expect(response.status).toBe(200);
    expect(response.body.image).toBe("https://images.example.com/new.jpg");
    expect(response.body.images).toEqual([
      "https://images.example.com/new.jpg",
    ]);
  });

  it("rejects an empty body and an unknown product", async () => {
    const agent = await signInAsAdmin();
    const empty = await agent
      .patch(`/api/admin/products/${products[0]!.id}`)
      .send({});
    const missing = await agent
      .patch("/api/admin/products/9999")
      .send({ name: "Ghost product" });

    expect(empty.status).toBe(400);
    expect(missing.status).toBe(404);
  });

  it("refuses an old price that is not above the price", async () => {
    const agent = await signInAsAdmin();
    const response = await agent
      .patch(`/api/admin/products/${products[0]!.id}`)
      .send({ price: 100, compareAtPrice: 80 });

    expect(response.status).toBe(400);
    expect(response.body.fields[0].field).toBe("compareAtPrice");
  });
});
