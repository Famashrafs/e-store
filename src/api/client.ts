import type { Product, ProductFacets } from "../types";

/**
 * Empty by default so the app calls the API on its own origin: the Vite dev
 * server proxies /api to the local API, and a Vercel deployment can serve the
 * same paths from a serverless function. Set VITE_API_URL to point elsewhere.
 */
import { request } from "./http";

async function getJson<T>(path: string): Promise<T> {
  return request<T>(path, { headers: {} });
}

/** `query` is an already-encoded query string such as "category=best&sort=rating". */
export function fetchProducts(query?: string): Promise<Product[]> {
  return getJson<Product[]>(
    query ? `/api/products?${query}` : "/api/products"
  );
}

export function fetchProduct(id: string | number): Promise<Product> {
  return getJson<Product>(`/api/products/${encodeURIComponent(String(id))}`);
}

export function fetchProductFacets(): Promise<ProductFacets> {
  return getJson<ProductFacets>("/api/products/facets");
}

export interface NewsletterSignupResult {
  subscribed: boolean;
  alreadySubscribed: boolean;
}

/** Adds an address to the newsletter list. Sending it twice is not an error. */
export function subscribeToNewsletter(
  email: string
): Promise<NewsletterSignupResult> {
  return request<NewsletterSignupResult>("/api/newsletter", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}
