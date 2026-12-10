// @vitest-environment node
import { describe, expect, it } from "vitest";
import { buildCorsOptions } from "./cors";

describe("buildCorsOptions", () => {
  it("allows any origin in development", () => {
    expect(buildCorsOptions({ NODE_ENV: "development" }).origin).toBe(true);
    expect(buildCorsOptions({}).origin).toBe(true);
    expect(buildCorsOptions({ NODE_ENV: "test" }).origin).toBe(true);
  });

  it("closes cross-origin access in production when no origins are listed", () => {
    expect(buildCorsOptions({ NODE_ENV: "production" }).origin).toBe(false);
  });

  it("allows only the listed origins in production", () => {
    expect(
      buildCorsOptions({
        NODE_ENV: "production",
        CORS_ORIGINS: "https://e-store.vercel.app",
      }).origin
    ).toEqual(["https://e-store.vercel.app"]);
  });

  it("parses a comma-separated origin list and ignores blanks", () => {
    expect(
      buildCorsOptions({
        NODE_ENV: "production",
        CORS_ORIGINS: "https://e-store.vercel.app, https://e-store-git-main.vercel.app , ",
      }).origin
    ).toEqual([
      "https://e-store.vercel.app",
      "https://e-store-git-main.vercel.app",
    ]);
  });
});
