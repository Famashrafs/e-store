// @vitest-environment node
import { generateKeyPairSync, sign as signPayload } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import request from "supertest";
import app from "../app";
import { setGoogleKeysFetcher } from "../lib/googleIdToken";
import { UserModel } from "../models/userModel";

const CLIENT_ID = "test-client-id.apps.googleusercontent.com";
const KID = "test-key-1";
const PASSWORD = "correct horse battery";

const { privateKey, publicKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
});
const publicJwk = publicKey.export({ format: "jwk" }) as { n: string; e: string };

let mongod: MongoMemoryServer;

function encode(value: object): string {
  return Buffer.from(JSON.stringify(value), "utf8").toString("base64url");
}

function googleToken(claims: { sub?: string; email?: string; name?: string } = {}): string {
  const now = Math.floor(Date.now() / 1000);
  const encodedHeader = encode({ alg: "RS256", kid: KID, typ: "JWT" });
  const encodedPayload = encode({
    iss: "https://accounts.google.com",
    aud: CLIENT_ID,
    sub: "google-sub-1",
    email: "google-shopper@example.com",
    email_verified: true,
    name: "Google Shopper",
    iat: now,
    exp: now + 600,
    ...claims,
  });
  const signature = signPayload(
    "RSA-SHA256",
    Buffer.from(`${encodedHeader}.${encodedPayload}`, "utf8"),
    privateKey
  ).toString("base64url");

  return `${encodedHeader}.${encodedPayload}.${signature}`;
}

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri("e-store-google-test"));
  await UserModel.syncIndexes();
  process.env.GOOGLE_CLIENT_ID = CLIENT_ID;
}, 120000);

beforeEach(() => {
  setGoogleKeysFetcher(async () => ({
    keys: [{ kid: KID, kty: "RSA", alg: "RS256", n: publicJwk.n, e: publicJwk.e }],
  }));
});

afterAll(async () => {
  delete process.env.GOOGLE_CLIENT_ID;
  setGoogleKeysFetcher(null);
  await mongoose.disconnect();
  await mongod.stop();
});

describe("POST /api/auth/google", () => {
  it("creates the account on the first Google sign-in and keeps the session", async () => {
    const agent = request.agent(app);
    const response = await agent
      .post("/api/auth/google")
      .send({ credential: googleToken() });

    expect(response.status).toBe(200);
    expect(response.body.user).toMatchObject({
      email: "google-shopper@example.com",
      name: "Google Shopper",
      role: "customer",
    });

    const me = await agent.get("/api/auth/me");

    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe("google-shopper@example.com");

    const stored = await UserModel.findOne({
      email: "google-shopper@example.com",
    })
      .lean()
      .exec();

    expect(stored?.googleSub).toBe("google-sub-1");
    // No password was invented for a Google-only account.
    expect(stored?.passwordHash).toBe("");
  });

  it("signs the same account in again without creating a duplicate", async () => {
    const first = await request(app)
      .post("/api/auth/google")
      .send({ credential: googleToken() });
    const second = await request(app)
      .post("/api/auth/google")
      .send({ credential: googleToken() });

    expect(second.status).toBe(200);
    expect(second.body.user.id).toBe(first.body.user.id);

    const count = await UserModel.countDocuments({
      email: "google-shopper@example.com",
    }).exec();

    expect(count).toBe(1);
  });

  it("links Google to an existing password account and keeps the password working", async () => {
    const signup = await request(app).post("/api/auth/signup").send({
      email: "both@example.com",
      password: PASSWORD,
      name: "Both Ways",
    });

    expect(signup.status).toBe(201);

    const google = await request(app)
      .post("/api/auth/google")
      .send({
        credential: googleToken({ sub: "google-sub-both", email: "both@example.com" }),
      });

    expect(google.status).toBe(200);
    expect(google.body.user.id).toBe(signup.body.user.id);

    const passwordLogin = await request(app)
      .post("/api/auth/login")
      .send({ email: "both@example.com", password: PASSWORD });

    expect(passwordLogin.status).toBe(200);
  });

  it("refuses a password login on a Google-only account", async () => {
    await request(app)
      .post("/api/auth/google")
      .send({ credential: googleToken({ sub: "google-sub-only", email: "only-google@example.com" }) });

    const response = await request(app)
      .post("/api/auth/login")
      .send({ email: "only-google@example.com", password: PASSWORD });

    expect(response.status).toBe(401);
    expect(response.body.error).toContain("signs in with Google");
  });

  it("rejects a request with no credential", async () => {
    const response = await request(app).post("/api/auth/google").send({});

    expect(response.status).toBe(400);
  });

  it("answers 503 when the server has no Google client id", async () => {
    const saved = process.env.GOOGLE_CLIENT_ID;
    delete process.env.GOOGLE_CLIENT_ID;

    try {
      const response = await request(app)
        .post("/api/auth/google")
        .send({ credential: googleToken() });

      expect(response.status).toBe(503);
    } finally {
      process.env.GOOGLE_CLIENT_ID = saved;
    }
  });
});
