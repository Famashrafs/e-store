// @vitest-environment node
import { generateKeyPairSync, sign as signPayload } from "node:crypto";
import { beforeEach, describe, expect, it, vi, type Mock } from "vitest";
import { setGoogleKeysFetcher, verifyGoogleIdToken } from "./googleIdToken";

const CLIENT_ID = "test-client-id.apps.googleusercontent.com";
const KID = "test-key-1";

const { privateKey, publicKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
});

const publicJwk = publicKey.export({ format: "jwk" }) as { n: string; e: string };

function encode(value: object): string {
  return Buffer.from(JSON.stringify(value), "utf8").toString("base64url");
}

interface Claims {
  iss?: string;
  aud?: string | string[];
  sub?: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  iat?: number;
  exp?: number;
}

function makeToken(claims: Claims = {}, header: Record<string, unknown> = {}): string {
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    iss: "https://accounts.google.com",
    aud: CLIENT_ID,
    sub: "google-user-1",
    email: "Shopper@Example.com",
    email_verified: true,
    name: "Shopper",
    iat: now,
    exp: now + 600,
    ...claims,
  };
  const encodedHeader = encode({ alg: "RS256", kid: KID, typ: "JWT", ...header });
  const encodedPayload = encode(payload);
  const signature = signPayload(
    "RSA-SHA256",
    Buffer.from(`${encodedHeader}.${encodedPayload}`, "utf8"),
    privateKey
  ).toString("base64url");

  return `${encodedHeader}.${encodedPayload}.${signature}`;
}

interface TestJwk {
  kid: string;
  kty: string;
  alg?: string;
  use?: string;
  n: string;
  e: string;
}

let fetchKeys: Mock<() => Promise<{ keys: TestJwk[] }>>;

beforeEach(() => {
  fetchKeys = vi.fn(async () => ({
    keys: [
      {
        kid: KID,
        kty: "RSA",
        alg: "RS256",
        use: "sig",
        n: publicJwk.n,
        e: publicJwk.e,
      },
    ],
  }));

  setGoogleKeysFetcher(fetchKeys);
});

describe("verifyGoogleIdToken", () => {
  it("accepts a signed token and returns the account", async () => {
    const identity = await verifyGoogleIdToken(makeToken(), CLIENT_ID);

    expect(identity).toEqual({
      sub: "google-user-1",
      email: "shopper@example.com",
      name: "Shopper",
    });
  });

  it("rejects a token minted for another client id", async () => {
    await expect(
      verifyGoogleIdToken(makeToken({ aud: "someone-else.apps" }), CLIENT_ID)
    ).rejects.toMatchObject({ status: 401 });
  });

  it("rejects an expired token", async () => {
    const past = Math.floor(Date.now() / 1000) - 3600;

    await expect(
      verifyGoogleIdToken(makeToken({ iat: past, exp: past + 60 }), CLIENT_ID)
    ).rejects.toMatchObject({ status: 401 });
  });

  it("rejects a payload that was changed after signing", async () => {
    const [header, , signature] = makeToken().split(".");
    const tampered = encode({
      iss: "https://accounts.google.com",
      aud: CLIENT_ID,
      sub: "someone-else",
      email: "attacker@example.com",
      email_verified: true,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 600,
    });

    await expect(
      verifyGoogleIdToken(`${header}.${tampered}.${signature}`, CLIENT_ID)
    ).rejects.toMatchObject({ status: 401 });
  });

  it("rejects an unsigned token", async () => {
    const [header, payload] = makeToken().split(".");

    await expect(
      verifyGoogleIdToken(`${header}.${payload}.`, CLIENT_ID)
    ).rejects.toMatchObject({ status: 401 });
  });

  it("rejects a token signed with a key Google does not publish", async () => {
    const other = generateKeyPairSync("rsa", { modulusLength: 2048 });
    const otherJwk = other.publicKey.export({ format: "jwk" }) as {
      n: string;
      e: string;
    };

    fetchKeys.mockResolvedValue({
      keys: [{ kid: KID, kty: "RSA", n: otherJwk.n, e: otherJwk.e }],
    });

    await expect(verifyGoogleIdToken(makeToken(), CLIENT_ID)).rejects.toMatchObject(
      { status: 401 }
    );
  });

  it("refetches the keys once when the token names an unknown key id", async () => {
    await expect(
      verifyGoogleIdToken(makeToken({}, { kid: "rotated-key" }), CLIENT_ID)
    ).rejects.toMatchObject({ status: 401 });

    expect(fetchKeys).toHaveBeenCalledTimes(2);
  });

  it("rejects an unverified email address", async () => {
    await expect(
      verifyGoogleIdToken(makeToken({ email_verified: false }), CLIENT_ID)
    ).rejects.toMatchObject({
      status: 401,
      body: { error: "That Google account has no verified email address" },
    });
  });

  it("refuses to verify anything when the server has no client id", async () => {
    await expect(verifyGoogleIdToken(makeToken(), "")).rejects.toMatchObject({
      status: 503,
    });
  });
});
