// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import request from "supertest";
import app from "../app";
import { resetRateLimits } from "../lib/rateLimit";
import { clearSentMail, sentMail, setMailSenderForTests } from "../services/mailer";
import { hashResetToken } from "../services/passwordResetService";
import { hashPassword } from "../services/password";
import { resetTokenRepository } from "../models/resetTokenModel";
import { UserModel } from "../models/userModel";

const EMAIL = "reset-shopper@example.com";
const OLD_PASSWORD = "correct horse battery";
const NEW_PASSWORD = "a much better passphrase";

let mongod: MongoMemoryServer;
let userId: string;

function lastTokenFromMail(): string {
  const messages = sentMail();
  const last = messages[messages.length - 1];

  expect(last).toBeDefined();

  const match = /reset-password\?token=([a-f0-9]{64})/.exec(last!.text);

  expect(match).not.toBeNull();

  return match![1]!;
}

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri("e-store-reset-test"));
  await UserModel.syncIndexes();
  // Capture mail instead of printing it or calling a provider.
  setMailSenderForTests(async () => ({ transport: "resend", delivered: true }));
}, 120000);

beforeEach(async () => {
  resetRateLimits();
  clearSentMail();
  await UserModel.deleteMany({}).exec();

  const created = await UserModel.create({
    email: EMAIL,
    name: "Reset Shopper",
    passwordHash: await hashPassword(OLD_PASSWORD),
  });

  userId = created._id.toString();
});

afterAll(async () => {
  setMailSenderForTests(null);
  await mongoose.disconnect();
  await mongod.stop();
});

describe("POST /api/auth/forgot-password", () => {
  it("answers the same way for an address with no account and sends nothing", async () => {
    const response = await request(app)
      .post("/api/auth/forgot-password")
      .send({ email: "nobody@example.com" });

    expect(response.status).toBe(200);
    expect(response.body.message).toContain("If that email has an account");
    expect(sentMail()).toHaveLength(0);
  });

  it("mails a single-use link to a real account", async () => {
    const response = await request(app)
      .post("/api/auth/forgot-password")
      .send({ email: EMAIL });

    expect(response.status).toBe(200);
    expect(response.body.message).toContain("If that email has an account");
    expect(sentMail()).toHaveLength(1);

    const token = lastTokenFromMail();
    const check = await request(app).get(`/api/auth/reset-password/${token}`);

    expect(check.body).toEqual({ valid: true });
  });

  it("rejects a malformed address before doing any work", async () => {
    const response = await request(app)
      .post("/api/auth/forgot-password")
      .send({ email: "not-an-email" });

    expect(response.status).toBe(400);
    expect(sentMail()).toHaveLength(0);
  });

  it("rate limits repeated requests for the same address", async () => {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const response = await request(app)
        .post("/api/auth/forgot-password")
        .send({ email: EMAIL });

      expect(response.status).toBe(200);
    }

    const blocked = await request(app)
      .post("/api/auth/forgot-password")
      .send({ email: EMAIL });

    expect(blocked.status).toBe(429);
  });
});

describe("POST /api/auth/reset-password", () => {
  it("sets the new password, signs other sessions out and burns the link", async () => {
    const agent = request.agent(app);
    const signIn = await agent
      .post("/api/auth/login")
      .send({ email: EMAIL, password: OLD_PASSWORD });

    expect(signIn.status).toBe(200);
    expect((await agent.get("/api/auth/me")).status).toBe(200);

    await request(app).post("/api/auth/forgot-password").send({ email: EMAIL });
    const token = lastTokenFromMail();

    const reset = await request(app)
      .post("/api/auth/reset-password")
      .send({ token, password: NEW_PASSWORD });

    expect(reset.status).toBe(200);

    // The session that existed before the reset is gone.
    expect((await agent.get("/api/auth/me")).status).toBe(401);

    const oldLogin = await request(app)
      .post("/api/auth/login")
      .send({ email: EMAIL, password: OLD_PASSWORD });
    expect(oldLogin.status).toBe(401);

    const newLogin = await request(app)
      .post("/api/auth/login")
      .send({ email: EMAIL, password: NEW_PASSWORD });
    expect(newLogin.status).toBe(200);

    const replay = await request(app)
      .post("/api/auth/reset-password")
      .send({ token, password: "yet another password" });
    expect(replay.status).toBe(400);

    expect((await request(app).get(`/api/auth/reset-password/${token}`)).body).toEqual({
      valid: false,
    });
  });

  it("refuses an expired link", async () => {
    const token = "expired-token-value";

    await resetTokenRepository.create({
      tokenHash: hashResetToken(token),
      userId,
      expiresAt: new Date(Date.now() - 60_000),
    });

    expect((await request(app).get(`/api/auth/reset-password/${token}`)).body).toEqual({
      valid: false,
    });

    const response = await request(app)
      .post("/api/auth/reset-password")
      .send({ token, password: NEW_PASSWORD });

    expect(response.status).toBe(400);
  });

  it("validates the new password before touching the account", async () => {
    await request(app).post("/api/auth/forgot-password").send({ email: EMAIL });
    const token = lastTokenFromMail();

    const response = await request(app)
      .post("/api/auth/reset-password")
      .send({ token, password: "short" });

    expect(response.status).toBe(400);
    expect(response.body.fields).toEqual([
      { field: "password", message: "Password must be at least 8 characters" },
    ]);

    // The link survives a rejected attempt, so the user can try again.
    expect((await request(app).get(`/api/auth/reset-password/${token}`)).body).toEqual({
      valid: true,
    });
  });
});
