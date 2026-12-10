import type { CorsOptions } from "cors";

export interface CorsEnvironment {
  NODE_ENV?: string;
  CORS_ORIGINS?: string;
}

/**
 * In development the Vite server runs on its own port, so any origin is
 * allowed. In production the site and this API are served from the same
 * origin, so cross-origin access is closed unless CORS_ORIGINS names the
 * allowed origins explicitly.
 */
export function buildCorsOptions(
  env: CorsEnvironment = process.env
): CorsOptions {
  if (env.NODE_ENV !== "production") {
    return { origin: true };
  }

  const allowedOrigins = (env.CORS_ORIGINS ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  return { origin: allowedOrigins.length > 0 ? allowedOrigins : false };
}
