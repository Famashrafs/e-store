import type { ApiErrorBody, FieldError } from "../types";

/**
 * Empty by default so the app calls the API on its own origin: the Vite dev
 * server proxies /api to the local API, and a Vercel deployment can serve the
 * same paths from a serverless function. Set VITE_API_URL to point elsewhere.
 */
export const baseUrl: string = import.meta.env.VITE_API_URL ?? "";

export class ApiError extends Error {
  readonly status: number;
  readonly body: ApiErrorBody;

  constructor(status: number, body: ApiErrorBody) {
    super(body.error || "Request failed");
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }

  get fields(): FieldError[] {
    return this.body.fields ?? [];
  }
}

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    credentials: "same-origin",
    headers: {
      "content-type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const body: unknown = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new ApiError(response.status, body as ApiErrorBody);
  }

  return body as T;
}
