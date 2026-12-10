// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import request from "supertest";
import app from "../app";
import { products } from "../data/products";
import { ProductModel } from "../models/productModel";

let mongod: MongoMemoryServer;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri("e-store-test"));
  await ProductModel.insertMany(products);
}, 120000);

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

describe("GET /api/products", () => {
  it("returns the whole catalog from the database", async () => {
    const response = await request(app).get("/api/products");

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body).toHaveLength(products.length);
    expect(response.body[0]).toMatchObject({
      id: 1,
      category: "best",
      name: products[0]?.name,
    });
  });

  it("returns plain product documents without Mongo internals", async () => {
    const response = await request(app).get("/api/products");
    const first = response.body[0] as Record<string, unknown>;

    expect(Object.keys(first).sort()).toEqual([
      "brand",
      "category",
      "compareAtPrice",
      "description",
      "id",
      "image",
      "imageCredits",
      "imageMeta",
      "images",
      "name",
      "price",
      "rating",
      "ratingCount",
      "stock",
    ]);
  });

  it("allows the calling origin outside production", async () => {
    const response = await request(app)
      .get("/api/products")
      .set("Origin", "http://localhost:5173");

    expect(response.headers["access-control-allow-origin"]).toBe(
      "http://localhost:5173"
    );
  });
});

describe("GET /api/products/:id", () => {
  it("returns one product by id", async () => {
    const response = await request(app).get("/api/products/1");

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ id: 1, name: products[0]?.name });
  });

  it("answers 404 for an id that is not in the catalog", async () => {
    const response = await request(app).get("/api/products/9999");

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: "Product not found" });
  });

  it("answers 400 for an id that is not a number", async () => {
    const response = await request(app).get("/api/products/not-a-number");

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: "Product id must be an integer" });
  });
});
