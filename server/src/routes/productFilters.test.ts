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
  await mongoose.connect(mongod.getUri("e-store-filters-test"));
  await ProductModel.insertMany(products);
}, 120000);

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

function ids(body: Array<{ id: number }>): number[] {
  return body.map((product) => product.id).sort((a, b) => a - b);
}

describe("GET /api/products filters", () => {
  it("filters by category", async () => {
    const response = await request(app).get("/api/products?category=new");

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(8);
    expect(
      response.body.every(
        (product: { category: string }) => product.category === "new"
      )
    ).toBe(true);
  });

  it("searches names and brands case-insensitively", async () => {
    const byName = await request(app).get("/api/products?q=NIKE");
    const byBrand = await request(app).get("/api/products?q=aperture");

    expect(ids(byName.body)).toEqual([9, 11]);
    expect(ids(byBrand.body)).toEqual([18, 19]);
  });

  it("treats a regex-looking search as plain text", async () => {
    const response = await request(app).get("/api/products?q=.*");

    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });

  it("filters by one or more brands", async () => {
    const single = await request(app).get("/api/products?brand=Nike");
    const multiple = await request(app).get("/api/products?brand=Nike,Pulse");

    expect(ids(single.body)).toEqual([9, 11]);
    expect(ids(multiple.body)).toEqual([9, 11, 14, 16, 20]);
  });

  it("filters by price range", async () => {
    const min = await request(app).get("/api/products?minPrice=500");
    const max = await request(app).get("/api/products?maxPrice=50");
    const both = await request(app).get(
      "/api/products?minPrice=100&maxPrice=150"
    );

    expect(ids(min.body)).toEqual([3, 17, 22, 23]);
    expect(ids(max.body)).toEqual([8, 14, 16, 24]);
    expect(
      both.body.every(
        (product: { price: number }) =>
          product.price >= 100 && product.price <= 150
      )
    ).toBe(true);
  });

  it("filters by availability and offers", async () => {
    const inStock = await request(app).get("/api/products?inStock=true");
    const onSale = await request(app).get("/api/products?onSale=true");

    expect(ids(inStock.body)).not.toContain(4);
    expect(ids(inStock.body)).not.toContain(16);
    expect(inStock.body).toHaveLength(22);
    expect(ids(onSale.body)).toEqual([1, 3, 6, 11, 14, 17, 19, 22]);
  });

  it("filters by minimum rating", async () => {
    const response = await request(app).get("/api/products?minRating=4.7");

    expect(ids(response.body)).toEqual([3, 6, 7, 17, 19, 22]);
  });

  it("sorts by price, rating and name", async () => {
    const cheapest = await request(app).get("/api/products?sort=price-asc");
    const dearest = await request(app).get("/api/products?sort=price-desc");
    const topRated = await request(app).get("/api/products?sort=rating");
    const byName = await request(app).get("/api/products?sort=name");

    expect(cheapest.body[0]).toMatchObject({ id: 24, price: 20 });
    expect(dearest.body[0]).toMatchObject({ id: 17, price: 900 });
    expect(topRated.body[0]).toMatchObject({ id: 7, rating: 4.9 });
    expect(byName.body[0].name).toBe("Black bag");
    expect(byName.body).toHaveLength(products.length);
  });

  it("combines filters with a sort", async () => {
    const response = await request(app).get(
      "/api/products?category=sale&inStock=true&maxPrice=600&sort=price-asc"
    );

    expect(
      response.body.map((product: { price: number }) => product.price)
    ).toEqual([20, 70, 150, 350, 450, 550, 550]);
  });

  it("returns everything when no filter is given", async () => {
    const response = await request(app).get("/api/products");

    expect(response.body).toHaveLength(products.length);
  });

  it.each([
    ["category", "/api/products?category=shoes"],
    ["minPrice", "/api/products?minPrice=abc"],
    ["maxPrice", "/api/products?maxPrice=-5"],
    ["minRating", "/api/products?minRating=9"],
    ["sort", "/api/products?sort=cheapest"],
  ])("rejects an invalid %s", async (field, url) => {
    const response = await request(app).get(url);

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Invalid filter");
    expect(response.body.fields[0].field).toBe(field);
  });

  it("rejects a price range that is upside down", async () => {
    const response = await request(app).get(
      "/api/products?minPrice=100&maxPrice=10"
    );

    expect(response.status).toBe(400);
    expect(response.body.fields).toEqual([
      {
        field: "minPrice",
        message: "Minimum price must not be greater than maximum price",
      },
    ]);
  });
});

describe("GET /api/products/facets", () => {
  it("returns the brands, the price range and the catalog size", async () => {
    const response = await request(app).get("/api/products/facets");

    expect(response.status).toBe(200);
    expect(response.body.total).toBe(products.length);
    expect(response.body.priceMin).toBe(20);
    expect(response.body.priceMax).toBe(900);
    expect(response.body.brands).toEqual(
      [...new Set(products.map((product) => product.brand))].sort((a, b) =>
        a.localeCompare(b)
      )
    );
  });
});
