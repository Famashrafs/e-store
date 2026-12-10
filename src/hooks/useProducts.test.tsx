import { afterEach, describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { useProducts } from "./useProducts";
import { makeProduct } from "../test/fixtures";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useProducts", () => {
  it("starts loading, calls the API and exposes the catalog", async () => {
    const catalog = [
      makeProduct({ id: 1, name: "First" }),
      makeProduct({ id: 2, name: "Second" }),
    ];
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => catalog,
    });
    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHook(() => useProducts());

    expect(result.current.loading).toBe(true);
    expect(result.current.products).toEqual([]);

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/products");
    expect(result.current.products).toHaveLength(2);
    expect(result.current.error).toBeNull();
  });

  it("reports a failed request instead of throwing", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false, status: 500, json: async () => ({}) })
    );

    const { result } = renderHook(() => useProducts());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.products).toEqual([]);
    expect(result.current.error).toBe("Request failed");
  });

  it("reports a network failure", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("Failed to fetch"))
    );

    const { result } = renderHook(() => useProducts());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.error).toBe("Failed to fetch");
  });
});
