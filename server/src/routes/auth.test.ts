// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import request from "supertest";
import app from "../app";
import { SessionModel } from "../models/sessionModel";
import { UserModel } from "../models/userModel";

let mongod: MongoMemoryServer;

const CREDENTIALS = {
  email: "fam@example.com",
  password: "correct-horse-battery",
  name: "Fam Ashraf",
};

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri("e-store-auth-test"));
  await UserModel.syncIndexes();
}, 120000);

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

beforeEach(async () => {
  await UserModel.deleteMany({});
  await SessionModel.deleteMany({});
});

describe("POST /api/auth/signup", () => {
  it("creates the user and starts a session in an httpOnly cookie", async () => {
    const agent = request.agent(app);
    const response = await agent.post("/api/auth/signup").send(CREDENTIALS);

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      user: {
        id: expect.any(String),
        email: CREDENTIALS.email,
        name: CREDENTIALS.name,
        role: "customer",
        avatarUrl: null,
      },
    });

    const cookies = response.headers["set-cookie"] as unknown as string[];
    const session = cookies.find((cookie) => cookie.startsWith("sid="));

    expect(session).toBeDefined();
    expect(session).toContain("HttpOnly");
    expect(session).toContain("SameSite=Lax");

    const me = await agent.get("/api/auth/me");
    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe(CREDENTIALS.email);
  });

  it("never stores the password in plain text", async () => {
    await request(app).post("/api/auth/signup").send(CREDENTIALS);
    const stored = await UserModel.findOne({ email: CREDENTIALS.email });

    expect(stored?.passwordHash).toBeDefined();
    expect(stored?.passwordHash).not.toBe(CREDENTIALS.password);
    expect(stored?.passwordHash?.startsWith("$2")).toBe(true);
  });

  it("rejects a duplicate email", async () => {
    await request(app).post("/api/auth/signup").send(CREDENTIALS);
    const response = await request(app).post("/api/auth/signup").send(CREDENTIALS);

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      error: "That email is already registered",
      fields: [
        { field: "email", message: "That email is already registered" },
      ],
    });
  });

  it("returns field errors for invalid input", async () => {
    const response = await request(app)
      .post("/api/auth/signup")
      .send({ email: "not-an-email", password: "short" });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Validation failed");
    expect(response.body.fields).toEqual([
      { field: "email", message: "Enter a valid email address" },
      { field: "password", message: "Password must be at least 8 characters" },
    ]);
  });
});

describe("POST /api/auth/login", () => {
  beforeEach(async () => {
    await request(app).post("/api/auth/signup").send(CREDENTIALS);
  });

  it("signs in with the right password", async () => {
    const agent = request.agent(app);
    const response = await agent
      .post("/api/auth/login")
      .send({ email: CREDENTIALS.email, password: CREDENTIALS.password });

    expect(response.status).toBe(200);
    expect(response.body.user.email).toBe(CREDENTIALS.email);

    const me = await agent.get("/api/auth/me");
    expect(me.status).toBe(200);
  });

  it("rejects a wrong password with a generic message", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({ email: CREDENTIALS.email, password: "wrong-password" });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: "Invalid email or password" });
  });

  it("gives the same answer for an unknown email", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({ email: "nobody@example.com", password: "wrong-password" });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: "Invalid email or password" });
  });

  it("locks the account after five failed attempts", async () => {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await request(app)
        .post("/api/auth/login")
        .send({ email: CREDENTIALS.email, password: "wrong-password" });
    }

    const locked = await request(app)
      .post("/api/auth/login")
      .send({ email: CREDENTIALS.email, password: CREDENTIALS.password });

    expect(locked.status).toBe(429);
    expect(locked.body.error).toContain("Too many failed attempts");
  });
});

describe("POST /api/auth/logout", () => {
  it("ends the session and clears the cookie", async () => {
    const agent = request.agent(app);
    await agent.post("/api/auth/signup").send(CREDENTIALS);

    const response = await agent.post("/api/auth/logout");

    expect(response.status).toBe(204);
    const cookies = response.headers["set-cookie"] as unknown as string[];
    expect(cookies.some((cookie) => cookie.startsWith("sid=;"))).toBe(true);

    const me = await agent.get("/api/auth/me");
    expect(me.status).toBe(401);
  });
});

describe("GET /api/account", () => {
  it("answers 401 without a session", async () => {
    const response = await request(app).get("/api/account");

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: "You need to sign in" });
  });

  it("answers with the user when a session is present", async () => {
    const agent = request.agent(app);
    await agent.post("/api/auth/signup").send(CREDENTIALS);

    const response = await agent.get("/api/account");

    expect(response.status).toBe(200);
    expect(response.body.user.email).toBe(CREDENTIALS.email);
  });
});
