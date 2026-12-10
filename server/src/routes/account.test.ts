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
  email: "account@example.com",
  password: "correct-horse-battery",
  name: "Account Tester",
};

const AVATAR =
  "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==";

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri("e-store-account-test"));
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

async function signedInAgent() {
  const agent = request.agent(app);
  await agent.post("/api/auth/signup").send(CREDENTIALS);

  return agent;
}

describe("PATCH /api/account", () => {
  it("refuses an anonymous caller", async () => {
    const response = await request(app).patch("/api/account").send({ name: "Nope" });

    expect(response.status).toBe(401);
  });

  it("saves the name and picture and returns them on the session", async () => {
    const agent = await signedInAgent();
    const response = await agent
      .patch("/api/account")
      .send({ name: "Fam Ashraf", avatarUrl: AVATAR });

    expect(response.status).toBe(200);
    expect(response.body.user).toEqual({
      id: expect.any(String),
      email: CREDENTIALS.email,
      name: "Fam Ashraf",
      role: "customer",
      avatarUrl: AVATAR,
    });

    const me = await agent.get("/api/auth/me");
    expect(me.body.user.name).toBe("Fam Ashraf");
    expect(me.body.user.avatarUrl).toBe(AVATAR);
  });

  it("removes the picture when the field is null", async () => {
    const agent = await signedInAgent();
    await agent.patch("/api/account").send({ avatarUrl: AVATAR });

    const cleared = await agent.patch("/api/account").send({ avatarUrl: null });

    expect(cleared.status).toBe(200);
    expect(cleared.body.user.avatarUrl).toBeNull();
  });

  it("rejects an empty name and a picture that is not an image", async () => {
    const agent = await signedInAgent();
    const blankName = await agent.patch("/api/account").send({ name: "   " });
    const badPicture = await agent
      .patch("/api/account")
      .send({ avatarUrl: "javascript:alert(1)" });

    expect(blankName.status).toBe(400);
    expect(blankName.body.fields[0].field).toBe("name");
    expect(badPicture.status).toBe(400);
    expect(badPicture.body.fields[0].field).toBe("avatarUrl");
  });

  it("rejects a body with nothing to update", async () => {
    const agent = await signedInAgent();
    const response = await agent.patch("/api/account").send({});

    expect(response.status).toBe(400);
  });
});
