// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import request from "supertest";
import app from "../app";
import { products } from "../data/products";
import { ImageModel } from "../models/imageModel";
import { sweepUnreferencedImages } from "../services/imageService";
import { ProductModel } from "../models/productModel";
import { SessionModel } from "../models/sessionModel";
import { UserModel } from "../models/userModel";

let mongod: MongoMemoryServer;

const ADMIN = {
  email: "upload-admin@example.com",
  password: "correct horse battery",
  name: "Upload Admin",
};

const CUSTOMER = {
  email: "upload-shopper@example.com",
  password: "correct horse battery",
  name: "Upload Shopper",
};

/** A real 1x1 PNG, so the type check is exercised on real bytes. */
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64"
);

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
  await mongoose.connect(mongod.getUri("e-store-uploads-test"));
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
  await ImageModel.deleteMany({});
  await ProductModel.insertMany(products.slice(0, 3));
});

describe("POST /api/admin/uploads", () => {
  it("stores a picture and serves it back with a long cache", async () => {
    const agent = await signInAsAdmin();
    const upload = await agent.post("/api/admin/uploads").send({
      data: `data:image/png;base64,${PNG.toString("base64")}`,
    });

    expect(upload.status).toBe(201);
    expect(upload.body).toMatchObject({
      contentType: "image/png",
      bytes: PNG.length,
    });
    expect(upload.body.url).toMatch(/^\/api\/images\/[a-f0-9]{24}$/);

    const served = await request(app).get(upload.body.url as string);

    expect(served.status).toBe(200);
    expect(served.headers["content-type"]).toContain("image/png");
    expect(served.headers["cache-control"]).toContain("immutable");
    expect(served.headers["x-content-type-options"]).toBe("nosniff");
    expect(served.headers["content-length"]).toBe(String(PNG.length));
    expect(Buffer.from(served.body as Buffer).length).toBe(PNG.length);
  });

  it("refuses a file whose bytes are not a picture", async () => {
    const agent = await signInAsAdmin();
    const response = await agent.post("/api/admin/uploads").send({
      data: `data:image/png;base64,${Buffer.from("<script>alert(1)</script>").toString("base64")}`,
    });

    expect(response.status).toBe(415);
    expect(await ImageModel.countDocuments()).toBe(0);
  });

  it("refuses a picture over the size limit", async () => {
    const agent = await signInAsAdmin();
    const big = Buffer.concat([PNG, Buffer.alloc(3 * 1024 * 1024 + 16)]);
    const response = await agent.post("/api/admin/uploads").send({
      data: `data:image/png;base64,${big.toString("base64")}`,
    });

    expect(response.status).toBe(413);
    expect(await ImageModel.countDocuments()).toBe(0);
  });

  it("is closed to customers and to signed-out visitors", async () => {
    const customer = await signUp(CUSTOMER);
    const body = { data: `data:image/png;base64,${PNG.toString("base64")}` };

    expect((await customer.post("/api/admin/uploads").send(body)).status).toBe(403);
    expect((await request(app).post("/api/admin/uploads").send(body)).status).toBe(401);
    expect(await ImageModel.countDocuments()).toBe(0);
  });

  it("answers 404 for an image that does not exist", async () => {
    const response = await request(app).get("/api/images/64b7f9f2c1a2b3d4e5f60718");

    expect(response.status).toBe(404);
  });
});

describe("PATCH /api/admin/products/:id pictures", () => {
  it("saves the gallery and makes the first picture the main one", async () => {
    const agent = await signInAsAdmin();
    const upload = await agent.post("/api/admin/uploads").send({
      data: `data:image/png;base64,${PNG.toString("base64")}`,
    });
    const url = upload.body.url as string;

    const response = await agent
      .patch("/api/admin/products/1")
      .send({ images: [url, "https://images.example.com/side.jpg"] });

    expect(response.status).toBe(200);
    expect(response.body.images).toEqual([url, "https://images.example.com/side.jpg"]);
    expect(response.body.image).toBe(url);

    const stored = await ProductModel.findOne({ id: 1 }).lean().exec();
    expect(stored?.images).toEqual([url, "https://images.example.com/side.jpg"]);
  });

  it("rejects a gallery entry that is not a link or a local path", async () => {
    const agent = await signInAsAdmin();
    const response = await agent
      .patch("/api/admin/products/1")
      .send({ images: ["javascript:alert(1)"] });

    expect(response.status).toBe(400);
    expect(
      (response.body.fields as { field: string }[]).map((entry) => entry.field)
    ).toContain("images");
  });
});

describe("cleaning up pictures nothing uses", () => {
  async function uploadPng(agent: ReturnType<typeof request.agent>) {
    const upload = await agent.post("/api/admin/uploads").send({
      data: `data:image/png;base64,${PNG.toString("base64")}`,
    });

    return upload.body.url as string;
  }

  it("deletes the bytes once the picture leaves the product", async () => {
    const agent = await signInAsAdmin();
    const url = await uploadPng(agent);
    const id = url.split("/").pop()!;

    await agent.patch("/api/admin/products/1").send({ images: [url] });
    expect(await ImageModel.countDocuments()).toBe(1);

    // The product keeps a main picture, just not this one.
    await agent.patch("/api/admin/products/1").send({
      images: [],
      image: "https://images.example.com/keep.jpg",
    });

    const removed = await agent.delete(`/api/admin/uploads/${id}`);
    expect(removed.status).toBe(200);
    expect(removed.body).toEqual({ deleted: true });
    expect(await ImageModel.countDocuments()).toBe(0);
    expect((await request(app).get(url)).status).toBe(404);
  });

  it("keeps a picture a product still points at", async () => {
    const agent = await signInAsAdmin();
    const url = await uploadPng(agent);
    const id = url.split("/").pop()!;

    await agent.patch("/api/admin/products/1").send({ images: [url] });

    const refused = await agent.delete(`/api/admin/uploads/${id}`);
    expect(refused.status).toBe(409);
    expect(await ImageModel.countDocuments()).toBe(1);
    expect((await request(app).get(url)).status).toBe(200);
  });

  it("sweeps old pictures no product references", async () => {
    const agent = await signInAsAdmin();
    const keptUrl = await uploadPng(agent);
    const orphanUrl = await uploadPng(agent);

    await agent.patch("/api/admin/products/1").send({ images: [keptUrl] });

    const orphanId = orphanUrl.split("/").pop()!;
    // Age the orphan past the sweep's one-hour guard.
    await ImageModel.updateOne(
      { _id: orphanId },
      { $set: { createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000) } }
    ).exec();

    expect(await sweepUnreferencedImages()).toBe(1);
    expect(await ImageModel.countDocuments()).toBe(1);
    expect((await request(app).get(orphanUrl)).status).toBe(404);
    expect((await request(app).get(keptUrl)).status).toBe(200);
  });
});

describe("PATCH /api/admin/products/:id photo credits", () => {
  it("keeps a credit tied to its own picture", async () => {
    const agent = await signInAsAdmin();
    const upload = await agent.post("/api/admin/uploads").send({
      data: `data:image/png;base64,${PNG.toString("base64")}`,
    });
    const url = upload.body.url as string;

    const response = await agent.patch("/api/admin/products/1").send({
      images: [url, "https://images.example.com/side.jpg"],
      imageCredits: [{ name: "@studio", url: "https://example.com/studio", image: url }],
    });

    expect(response.status).toBe(200);
    expect(response.body.imageCredits).toEqual([
      { name: "@studio", url: "https://example.com/studio", image: url },
    ]);
  });

  it("refuses a credit without a real link", async () => {
    const agent = await signInAsAdmin();
    const response = await agent.patch("/api/admin/products/1").send({
      imageCredits: [{ name: "@studio", url: "javascript:alert(1)" }],
    });

    expect(response.status).toBe(400);
    expect(
      (response.body.fields as { field: string }[]).map((entry) => entry.field)
    ).toContain("imageCredits");
  });
});

describe("picture sizes", () => {
  it("serves the small and medium copies that were uploaded with it", async () => {
    const agent = await signInAsAdmin();
    const full = Buffer.concat([PNG, Buffer.alloc(64)]);
    const upload = await agent.post("/api/admin/uploads").send({
      data: `data:image/png;base64,${full.toString("base64")}`,
      medium: `data:image/png;base64,${PNG.toString("base64")}`,
      small: `data:image/png;base64,${PNG.toString("base64")}`,
    });

    expect(upload.status).toBe(201);
    const url = upload.body.url as string;

    const small = await request(app).get(`${url}?v=small`);
    const medium = await request(app).get(`${url}?v=medium`);
    const original = await request(app).get(url);

    expect(small.status).toBe(200);
    expect(small.headers["content-length"]).toBe(String(PNG.length));
    expect(medium.headers["content-length"]).toBe(String(PNG.length));
    expect(original.headers["content-length"]).toBe(String(full.length));
  });

  it("refuses a smaller copy that is not a picture", async () => {
    const agent = await signInAsAdmin();
    const response = await agent.post("/api/admin/uploads").send({
      data: `data:image/png;base64,${PNG.toString("base64")}`,
      small: `data:image/png;base64,${Buffer.from("<script>").toString("base64")}`,
    });

    expect(response.status).toBe(400);
    expect(await ImageModel.countDocuments()).toBe(0);
  });
});

describe("alt text and credits per picture", () => {
  it("keeps alt text and a credit with their own picture", async () => {
    const agent = await signInAsAdmin();
    const upload = await agent.post("/api/admin/uploads").send({
      data: `data:image/png;base64,${PNG.toString("base64")}`,
    });
    const url = upload.body.url as string;

    const response = await agent.patch("/api/admin/products/1").send({
      images: [url, "https://images.example.com/side.jpg"],
      imageMeta: [
        { url, alt: "Red faux fur slippers on a windowsill" },
        {
          url: "https://images.example.com/side.jpg",
          credit: { name: "@studio", url: "https://example.com/studio" },
        },
      ],
      imageCredits: [],
    });

    expect(response.status).toBe(200);
    expect(response.body.imageMeta).toEqual([
      { url, alt: "Red faux fur slippers on a windowsill" },
      {
        url: "https://images.example.com/side.jpg",
        credit: { name: "@studio", url: "https://example.com/studio" },
      },
    ]);
  });

  it("refuses alt text that is too long or a credit without a link", async () => {
    const agent = await signInAsAdmin();

    const tooLong = await agent.patch("/api/admin/products/1").send({
      imageMeta: [{ url: "https://images.example.com/a.jpg", alt: "x".repeat(200) }],
    });
    const noLink = await agent.patch("/api/admin/products/1").send({
      imageMeta: [
        {
          url: "https://images.example.com/a.jpg",
          credit: { name: "@studio", url: "javascript:alert(1)" },
        },
      ],
    });

    expect(tooLong.status).toBe(400);
    expect(noLink.status).toBe(400);
  });
});

describe("cleanup without a product save", () => {
  it("sweeps an abandoned upload when the next upload arrives", async () => {
    const agent = await signInAsAdmin();
    const abandoned = await agent.post("/api/admin/uploads").send({
      data: `data:image/png;base64,${PNG.toString("base64")}`,
    });
    const abandonedId = (abandoned.body.url as string).split("/").pop()!;

    await ImageModel.updateOne(
      { _id: abandonedId },
      { $set: { createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000) } }
    ).exec();

    // No product was saved in between: the upload itself clears the orphan.
    await agent.post("/api/admin/uploads").send({
      data: `data:image/png;base64,${PNG.toString("base64")}`,
    });

    expect(await ImageModel.countDocuments()).toBe(1);
  });

  it("lets a scheduler run the sweep without a session", async () => {
    const response = await request(app)
      .get("/api/admin/uploads/sweep")
      .set("x-vercel-cron", "1");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ deleted: 0 });
    expect(
      (await request(app).get("/api/admin/uploads/sweep")).status
    ).toBe(401);
  });
});
