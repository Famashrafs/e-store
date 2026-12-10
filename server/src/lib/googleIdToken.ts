import { createPublicKey, verify as verifySignature } from "node:crypto";
import { HttpError } from "./errors";

/**
 * Verifies a Google ID token without a client secret.
 *
 * The browser gets the token from Google Identity Services; this server checks
 * the RS256 signature against Google's published keys, then the issuer, the
 * audience (our client id) and the expiry. Nothing here trusts the client.
 */

export interface GoogleIdentity {
  sub: string;
  email: string;
  name: string;
}

interface JsonWebKey {
  kid?: string;
  kty?: string;
  n?: string;
  e?: string;
  alg?: string;
  use?: string;
}

interface JsonWebKeySet {
  keys: JsonWebKey[];
}

const GOOGLE_KEYS_URL = "https://www.googleapis.com/oauth2/v3/certs";
const KEY_CACHE_MS = 60 * 60 * 1000;
const CLOCK_SKEW_SECONDS = 60;
const VALID_ISSUERS = ["accounts.google.com", "https://accounts.google.com"];

async function fetchKeys(): Promise<JsonWebKeySet> {
  const response = await fetch(GOOGLE_KEYS_URL);

  if (!response.ok) {
    throw new Error(`Google keys request failed with ${response.status}`);
  }

  return (await response.json()) as JsonWebKeySet;
}

let keysFetcher: () => Promise<JsonWebKeySet> = fetchKeys;
let cachedKeys: { keys: JsonWebKeySet; fetchedAt: number } | null = null;

/**
 * Test seam: lets the suite serve its own keys so verification can be tested
 * without reaching Google. Passing null restores the real fetcher.
 */
export function setGoogleKeysFetcher(
  next: (() => Promise<JsonWebKeySet>) | null
): void {
  keysFetcher = next ?? fetchKeys;
  cachedKeys = null;
}

async function googleKeys(forceRefresh: boolean): Promise<JsonWebKeySet> {
  const fresh =
    cachedKeys !== null && Date.now() - cachedKeys.fetchedAt < KEY_CACHE_MS;

  if (fresh && !forceRefresh) {
    return cachedKeys!.keys;
  }

  const keys = await keysFetcher();
  cachedKeys = { keys, fetchedAt: Date.now() };

  return keys;
}

function decodeJson(segment: string): Record<string, unknown> {
  return JSON.parse(Buffer.from(segment, "base64url").toString("utf8")) as Record<
    string,
    unknown
  >;
}

function invalid(): HttpError {
  return new HttpError(401, { error: "Google sign-in could not be verified" });
}

function audienceMatches(audience: unknown, clientId: string): boolean {
  if (typeof audience === "string") {
    return audience === clientId;
  }

  return Array.isArray(audience) && audience.includes(clientId);
}

export async function verifyGoogleIdToken(
  idToken: string,
  clientId: string
): Promise<GoogleIdentity> {
  if (clientId === "") {
    throw new HttpError(503, {
      error: "Google sign-in is not configured on this server",
    });
  }

  const segments = idToken.split(".");

  if (segments.length !== 3) {
    throw invalid();
  }

  const [encodedHeader, encodedPayload, encodedSignature] = segments as [
    string,
    string,
    string,
  ];

  let header: Record<string, unknown>;
  let payload: Record<string, unknown>;

  try {
    header = decodeJson(encodedHeader);
    payload = decodeJson(encodedPayload);
  } catch {
    throw invalid();
  }

  if (header.alg !== "RS256" || typeof header.kid !== "string") {
    throw invalid();
  }

  const signature = Buffer.from(encodedSignature, "base64url");
  const signedData = Buffer.from(`${encodedHeader}.${encodedPayload}`, "utf8");

  const checkSignature = async (forceRefresh: boolean): Promise<boolean> => {
    const { keys } = await googleKeys(forceRefresh);
    const jwk = keys.find((key) => key.kid === header.kid);

    if (!jwk || jwk.kty !== "RSA" || !jwk.n || !jwk.e) {
      return false;
    }

    const publicKey = createPublicKey({
      key: { kty: "RSA", n: jwk.n, e: jwk.e },
      format: "jwk",
    });

    return verifySignature("RSA-SHA256", signedData, publicKey, signature);
  };

  let validSignature = false;

  try {
    validSignature = await checkSignature(false);

    if (!validSignature) {
      // Google rotates keys; a kid we do not know may simply be newer than the cache.
      validSignature = await checkSignature(true);
    }
  } catch {
    throw invalid();
  }

  if (!validSignature) {
    throw invalid();
  }

  const now = Math.floor(Date.now() / 1000);
  const expiresAt = typeof payload.exp === "number" ? payload.exp : 0;
  const issuedAt = typeof payload.iat === "number" ? payload.iat : 0;

  if (
    !VALID_ISSUERS.includes(String(payload.iss)) ||
    !audienceMatches(payload.aud, clientId) ||
    expiresAt + CLOCK_SKEW_SECONDS < now ||
    issuedAt - CLOCK_SKEW_SECONDS > now
  ) {
    throw invalid();
  }

  const email = typeof payload.email === "string" ? payload.email : "";
  const sub = typeof payload.sub === "string" ? payload.sub : "";

  if (email === "" || sub === "" || payload.email_verified !== true) {
    throw new HttpError(401, {
      error: "That Google account has no verified email address",
    });
  }

  return {
    sub,
    email: email.trim().toLowerCase(),
    name: typeof payload.name === "string" ? payload.name.trim() : "",
  };
}
